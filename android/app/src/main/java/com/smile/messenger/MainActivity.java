package com.smile.messenger;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends AppCompatActivity {
    private static final int REQUEST_FILE = 710;
    private static final int REQUEST_MEDIA_PERMISSIONS = 711;
    private static final int REQUEST_NOTIFICATIONS = 712;
    public static volatile boolean visible = false;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler uiHandler = new Handler(Looper.getMainLooper());
    private final AtomicBoolean discovering = new AtomicBoolean(false);
    private FrameLayout root;
    private WebView webView;
    private LinearLayout loadingView;
    private TextView loadingText;
    private String serverUrl = "";
    private ValueCallback<Uri[]> fileChooserCallback;
    private PermissionRequest pendingPermissionRequest;
    private boolean pageReady = false;
    private String pendingChatId;
    private String pendingCallFrom;
    private String pendingCallId;
    private boolean pendingCallVideo;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private boolean callAudioActive = false;
    private boolean callSpeakerRequested = true;
    private int previousAudioMode = AudioManager.MODE_NORMAL;
    private boolean previousSpeakerphoneOn = false;
    private int previousVolumeStream;
    private final AudioManager.OnAudioFocusChangeListener audioFocusListener = focusChange -> {
        // WebRTC owns capture/playback; a transient focus loss must not tear down the call UI.
    };
    private final Runnable wakeHint = () -> {
        if (discovering.get() && loadingText != null) loadingText.setText("Сервер просыпается…\nИногда это занимает до 30 секунд ⏳");
    };
    private final Runnable fallbackReady = () -> {
        if (!pageReady && !serverUrl.isEmpty()) {
            loadingView.setVisibility(View.GONE);
            dispatchPendingAction();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        updateSystemBars("classic");
        buildLayout();
        createWebView();
        readIntent(getIntent());
        askNotificationPermission();
        discoverAndLoad(true);
    }

    private void updateSystemBars(String theme) {
        boolean dark = "redjohn".equals(theme);
        int background;
        if (dark) background = Color.rgb(8, 3, 4);
        else if ("cyberpunk".equals(theme)) background = Color.rgb(231, 238, 244);
        else if ("sakura".equals(theme)) background = Color.rgb(244, 233, 241);
        else background = Color.rgb(234, 232, 243);
        getWindow().setStatusBarColor(background);
        // Нижняя панель продолжает тёмный rail макета и остаётся контрастной на Android 7.
        getWindow().setNavigationBarColor(dark ? Color.rgb(8, 3, 4) : Color.rgb(41, 38, 56));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(dark ? 0 : WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, mask);
            }
        } else {
            int flags = getWindow().getDecorView().getSystemUiVisibility();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            if (dark) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            else flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            getWindow().getDecorView().setSystemUiVisibility(flags);
        }
        if (webView != null) webView.setBackgroundColor(background);
    }

    private void buildLayout() {
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(234, 232, 243));
        loadingView = new LinearLayout(this);
        loadingView.setOrientation(LinearLayout.VERTICAL);
        loadingView.setGravity(Gravity.CENTER);
        loadingView.setPadding(48, 48, 48, 48);
        loadingView.setBackgroundColor(Color.rgb(234, 232, 243));
        TextView face = new TextView(this);
        face.setText("😊");
        face.setTextSize(68);
        face.setGravity(Gravity.CENTER);
        TextView title = new TextView(this);
        title.setText("Smile");
        title.setTextSize(34);
        title.setTextColor(Color.rgb(40, 37, 53));
        title.setGravity(Gravity.CENTER);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        loadingText = new TextView(this);
        loadingText.setText("Ищу сервер и подключаю…");
        loadingText.setTextColor(Color.rgb(153, 147, 165));
        loadingText.setTextSize(14);
        loadingText.setGravity(Gravity.CENTER);
        loadingText.setPadding(12, 28, 12, 20);
        ProgressBar progress = new ProgressBar(this);
        progress.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(Color.rgb(165, 138, 235)));
        loadingView.addView(face);
        loadingView.addView(title);
        loadingView.addView(loadingText);
        loadingView.addView(progress, new LinearLayout.LayoutParams(dp(38), dp(38)));
        setContentView(root);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void createWebView() {
        pageReady = false;
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(234, 232, 243));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setUserAgentString(settings.getUserAgentString() + " SmileAndroid/1.2");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, false);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        webView.addJavascriptInterface(new Bridge(), "Android");
        webView.setWebChromeClient(new SmileChromeClient());
        webView.setWebViewClient(new SmileWebClient());
        webView.setDownloadListener(new SmileDownloadListener());
        root.addView(webView, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (loadingView.getParent() != null) root.removeView(loadingView);
        root.addView(loadingView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        loadingView.setVisibility(View.VISIBLE);
    }

    private void discoverAndLoad(boolean refreshConfig) {
        if (!discovering.compareAndSet(false, true)) return;
        pageReady = false;
        loadingText.setText("Ищу сервер и подключаю…");
        loadingView.setVisibility(View.VISIBLE);
        uiHandler.removeCallbacks(wakeHint);
        uiHandler.postDelayed(wakeHint, 4500);
        executor.execute(() -> {
            String found = ServerFinder.findWorkingServer(getApplicationContext(), refreshConfig);
            runOnUiThread(() -> {
                uiHandler.removeCallbacks(wakeHint);
                discovering.set(false);
                if (isFinishing() || isDestroyed()) return;
                if (!found.isEmpty()) {
                    serverUrl = found;
                    loadingText.setText("Открываю Smile…");
                    webView.loadUrl(serverUrl + "/");
                    startChatService();
                    uiHandler.removeCallbacks(fallbackReady);
                    uiHandler.postDelayed(fallbackReady, 9000);
                } else {
                    showOffline();
                }
            });
        });
    }

    private void showOffline() {
        pageReady = false;
        loadingView.setVisibility(View.GONE);
        if (webView != null) webView.loadUrl("file:///android_asset/offline.html");
    }

    private void startChatService() {
        String token = ServerFinder.prefs(this).getString("token", "");
        if (token == null || token.isEmpty() || ServerFinder.getSavedServerUrl(this).isEmpty()) return;
        if (ServerFinder.prefs(this).getBoolean("password_change_required", false)) return;
        try {
            ContextCompat.startForegroundService(this, new Intent(this, ChatService.class));
        } catch (Exception error) {
            // Some Android builds defer background start; the next resume retries safely.
        }
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS);
        }
    }

    private boolean isTrustedUrl(String rawUrl) {
        if (rawUrl == null || serverUrl.isEmpty()) return false;
        try {
            Uri candidate = Uri.parse(rawUrl);
            Uri expected = Uri.parse(serverUrl);
            return expected.getScheme().equalsIgnoreCase(candidate.getScheme())
                    && expected.getHost().equalsIgnoreCase(candidate.getHost())
                    && effectivePort(expected) == effectivePort(candidate);
        } catch (Exception error) {
            return false;
        }
    }

    private int effectivePort(Uri uri) {
        if (uri.getPort() != -1) return uri.getPort();
        return "https".equalsIgnoreCase(uri.getScheme()) ? 443 : 80;
    }

    private void openExternal(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
        catch (ActivityNotFoundException error) { toast("Не нашлось приложения для этой ссылки"); }
    }

    private void readIntent(Intent intent) {
        if (intent == null) return;
        if (intent.hasExtra("smile_chat_id")) pendingChatId = intent.getStringExtra("smile_chat_id");
        if (intent.hasExtra("smile_call_from")) {
            pendingCallFrom = intent.getStringExtra("smile_call_from");
            pendingCallId = intent.getStringExtra("smile_call_id");
            pendingCallVideo = intent.getBooleanExtra("smile_call_video", false);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (Build.VERSION.SDK_INT < 27) {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
            }
        }
    }

    private void dispatchPendingAction() {
        if (webView == null || serverUrl.isEmpty()) return;
        if (pendingChatId != null) {
            String chat = pendingChatId;
            pendingChatId = null;
            webView.evaluateJavascript("window.smileOpenChat&&window.smileOpenChat(" + JSONObject.quote(chat) + ")", null);
        }
        if (pendingCallFrom != null) {
            String from = pendingCallFrom;
            String callId = pendingCallId == null ? "" : pendingCallId;
            boolean video = pendingCallVideo;
            pendingCallFrom = null; pendingCallId = null;
            webView.evaluateJavascript("window.smileIncomingCall&&window.smileIncomingCall(" + JSONObject.quote(from) + "," + video + "," + JSONObject.quote(callId) + ")", null);
        }
    }

    public void askServerUrl(boolean fromAutomaticCheck) {
        if (fromAutomaticCheck) return; // normal startup never prompts
        EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setHint("https://your-smile.onrender.com");
        input.setTextColor(Color.WHITE);
        input.setHintTextColor(Color.GRAY);
        input.setPadding(36, 20, 36, 20);
        String saved = ServerFinder.prefs(this).getString("manual_server_url", ServerFinder.DEFAULT_SERVER_URL);
        input.setText(saved == null ? "" : saved);
        FrameLayout wrapper = new FrameLayout(this);
        wrapper.setPadding(28, 12, 28, 0);
        wrapper.addView(input, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Адрес сервера Smile")
                .setMessage("Обычно это не нужно — Smile находит сервер сам. Вставь адрес, который прислал ассистент.")
                .setView(wrapper)
                .setNegativeButton("Отмена", null)
                .setPositiveButton("Подключить", null)
                .create();
        dialog.setOnShowListener(ignored -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(view -> {
            String candidate = ServerFinder.normalize(input.getText().toString());
            if (!ServerFinder.isHttpUrl(candidate)) { input.setError("Нужен адрес вида https://…"); return; }
            dialog.dismiss();
            loadingText.setText("Проверяю адрес…");
            loadingView.setVisibility(View.VISIBLE);
            executor.execute(() -> {
                boolean alive = ServerFinder.checkServer(candidate, 42000);
                runOnUiThread(() -> {
                    if (alive) {
                        ServerFinder.rememberManualServer(this, candidate);
                        serverUrl = candidate;
                        webView.loadUrl(serverUrl + "/");
                        startChatService();
                    } else {
                        toast("Этот сервер пока не отвечает. Проверь адрес или подожди полминуты.");
                        showOffline();
                    }
                });
            });
        }));
        dialog.show();
    }

    @SuppressWarnings("deprecation")
    private void beginCallAudioInternal() {
        try {
            if (audioManager == null) audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
            if (audioManager == null) return;
            if (!callAudioActive) {
                previousAudioMode = audioManager.getMode();
                previousSpeakerphoneOn = audioManager.isSpeakerphoneOn();
                previousVolumeStream = getVolumeControlStream();
                callAudioActive = true;
            }
            setVolumeControlStream(AudioManager.STREAM_VOICE_CALL);
            audioManager.setMode(AudioManager.MODE_IN_COMMUNICATION);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (audioFocusRequest == null) {
                    AudioAttributes attributes = new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build();
                    audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                            .setAudioAttributes(attributes)
                            .setOnAudioFocusChangeListener(audioFocusListener)
                            .build();
                }
                audioManager.requestAudioFocus(audioFocusRequest);
            } else {
                audioManager.requestAudioFocus(audioFocusListener, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            }
            applyCallAudioRoute();
        } catch (Exception error) {
            // A device-specific audio policy must never crash the WebView bridge.
        }
    }

    @SuppressWarnings("deprecation")
    private void applyCallAudioRoute() {
        if (!callAudioActive || audioManager == null) return;
        try {
            audioManager.setMode(AudioManager.MODE_IN_COMMUNICATION);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (callSpeakerRequested) {
                    AudioDeviceInfo speaker = null;
                    for (AudioDeviceInfo device : audioManager.getAvailableCommunicationDevices()) {
                        if (device.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) { speaker = device; break; }
                    }
                    if (speaker != null) audioManager.setCommunicationDevice(speaker);
                    else audioManager.setSpeakerphoneOn(true);
                } else {
                    // Automatic policy keeps Bluetooth/USB/wired headsets; otherwise it selects the earpiece.
                    audioManager.clearCommunicationDevice();
                    audioManager.setSpeakerphoneOn(false);
                }
            } else {
                audioManager.setSpeakerphoneOn(callSpeakerRequested);
            }
        } catch (Exception ignored) {
        }
    }

    @SuppressWarnings("deprecation")
    private void endCallAudioInternal() {
        if (!callAudioActive) { callSpeakerRequested = true; return; }
        callAudioActive = false;
        callSpeakerRequested = true;
        try {
            if (audioManager != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) audioManager.clearCommunicationDevice();
                audioManager.setSpeakerphoneOn(previousSpeakerphoneOn);
                audioManager.setMode(previousAudioMode);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    if (audioFocusRequest != null) audioManager.abandonAudioFocusRequest(audioFocusRequest);
                } else {
                    audioManager.abandonAudioFocus(audioFocusListener);
                }
            }
        } catch (Exception ignored) {
        } finally {
            setVolumeControlStream(previousVolumeStream);
        }
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }
    public void toast(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }

    private final class Bridge {
        @JavascriptInterface
        public void saveToken(String token) {
            String safe = token == null ? "" : token;
            ServerFinder.prefs(MainActivity.this).edit().putString("token", safe).apply();
            runOnUiThread(() -> {
                if (safe.isEmpty()) stopService(new Intent(MainActivity.this, ChatService.class));
                else startChatService();
            });
        }

        @JavascriptInterface
        public void setPasswordChangeRequired(boolean required) {
            ServerFinder.prefs(MainActivity.this).edit().putBoolean("password_change_required", required).apply();
        }

        @JavascriptInterface
        public String getToken() { return ServerFinder.prefs(MainActivity.this).getString("token", ""); }

        @JavascriptInterface
        public void setNick(String nick) { ServerFinder.prefs(MainActivity.this).edit().putString("nick", nick == null ? "" : nick).apply(); }

        @JavascriptInterface
        public String getNick() { return ServerFinder.prefs(MainActivity.this).getString("nick", ""); }

        @JavascriptInterface
        public void applyTheme(String theme) {
            runOnUiThread(() -> updateSystemBars(theme));
        }

        @JavascriptInterface
        public void keepScreenOn(boolean keep) {
            runOnUiThread(() -> {
                if (keep) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void beginCallAudio(boolean video) {
            // Видеозвонок начинается с громкой связи, обычный голосовой — с динамика уха.
            callSpeakerRequested = video;
            runOnUiThread(MainActivity.this::beginCallAudioInternal);
        }

        @JavascriptInterface
        public void setSpeakerphoneOn(boolean enabled) {
            callSpeakerRequested = enabled;
            runOnUiThread(MainActivity.this::applyCallAudioRoute);
        }

        @JavascriptInterface
        public void endCallAudio() {
            runOnUiThread(MainActivity.this::endCallAudioInternal);
        }

        @JavascriptInterface
        public void onIncomingCall(String from, boolean video) {
            keepScreenOn(true);
            if (!visible) startChatService();
        }

        @JavascriptInterface
        public void onCallStarted() {
            ChatService.cancelCallNotifications(MainActivity.this);
        }

        @JavascriptInterface
        public void askServerUrl() {
            runOnUiThread(() -> MainActivity.this.askServerUrl(false));
        }

        @JavascriptInterface
        public void retry() { runOnUiThread(() -> discoverAndLoad(true)); }

        @JavascriptInterface
        public void toast(String text) { runOnUiThread(() -> MainActivity.this.toast(String.valueOf(text))); }

        @JavascriptInterface
        public void onReady() {
            runOnUiThread(() -> {
                pageReady = true;
                uiHandler.removeCallbacks(fallbackReady);
                loadingView.setVisibility(View.GONE);
                dispatchPendingAction();
            });
        }
    }

    private final class SmileChromeClient extends WebChromeClient {
        @Override
        public void onPermissionRequest(PermissionRequest request) {
            if (!isTrustedUrl(request.getOrigin().toString())) { request.deny(); return; }
            List<String> missing = new ArrayList<>();
            for (String resource : request.getResources()) {
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)
                        && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    missing.add(Manifest.permission.CAMERA);
                }
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)
                        && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    missing.add(Manifest.permission.RECORD_AUDIO);
                }
            }
            if (missing.isEmpty()) request.grant(request.getResources());
            else {
                if (pendingPermissionRequest != null) pendingPermissionRequest.deny();
                pendingPermissionRequest = request;
                ActivityCompat.requestPermissions(MainActivity.this, missing.toArray(new String[0]), REQUEST_MEDIA_PERMISSIONS);
            }
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
            fileChooserCallback = callback;
            Intent intent;
            try {
                intent = params.createIntent();
                String[] accept = params.getAcceptTypes();
                if (accept != null && accept.length > 1) intent.putExtra(Intent.EXTRA_MIME_TYPES, accept);
                startActivityForResult(Intent.createChooser(intent, "Выбери файл для Smile"), REQUEST_FILE);
                return true;
            } catch (Exception error) {
                try {
                    intent = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                    startActivityForResult(Intent.createChooser(intent, "Выбери файл для Smile"), REQUEST_FILE);
                    return true;
                } catch (Exception fallbackError) {
                    fileChooserCallback = null;
                    toast("Не удалось открыть выбор файлов");
                    return false;
                }
            }
        }
    }

    private final class SmileWebClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            if (isTrustedUrl(url) || url.startsWith("file:///android_asset/") || url.startsWith("about:")) return false;
            if (url.startsWith("http://") || url.startsWith("https://")) { openExternal(url); return true; }
            return false;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (isTrustedUrl(url)) {
                loadingView.setVisibility(View.GONE);
                uiHandler.postDelayed(() -> { if (!pageReady) dispatchPendingAction(); }, 1200);
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame() && isTrustedUrl(request.getUrl().toString())) showOffline();
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
            if (request.isForMainFrame() && response.getStatusCode() >= 500) showOffline();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            root.removeView(webView);
            webView.destroy();
            createWebView();
            showOffline();
            return true;
        }
    }

    private final class SmileDownloadListener implements DownloadListener {
        @Override
        public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimeType, long contentLength) {
            if (Build.VERSION.SDK_INT < 29 || !isTrustedUrl(url)) { openExternal(url); return; }
            try {
                String name = android.webkit.URLUtil.guessFileName(url, contentDisposition, mimeType);
                DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                request.setTitle(name).setMimeType(mimeType);
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
                request.addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url));
                ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(request);
                toast("Скачиваю «" + name + "» в Загрузки ⬇");
            } catch (Exception error) { openExternal(url); }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQUEST_MEDIA_PERMISSIONS || pendingPermissionRequest == null) return;
        PermissionRequest request = pendingPermissionRequest;
        pendingPermissionRequest = null;
        boolean camera = ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
        boolean microphone = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        List<String> granted = new ArrayList<>();
        for (String resource : request.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource) && camera) granted.add(resource);
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource) && microphone) granted.add(resource);
        }
        if (granted.isEmpty()) request.deny(); else request.grant(granted.toArray(new String[0]));
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQUEST_FILE && fileChooserCallback != null) {
            Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            if (result == null && resultCode == RESULT_OK && data != null && data.getClipData() != null) {
                int count = data.getClipData().getItemCount();
                result = new Uri[count];
                for (int i = 0; i < count; i++) result[i] = data.getClipData().getItemAt(i).getUri();
            }
            fileChooserCallback.onReceiveValue(result);
            fileChooserCallback = null;
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        readIntent(intent);
        dispatchPendingAction();
    }

    @Override protected void onResume() { super.onResume(); visible = true; if (webView != null) webView.onResume(); startChatService(); }
    @Override protected void onPause() { visible = false; if (webView != null) webView.onPause(); super.onPause(); }

    @Override
    public void onBackPressed() {
        if (webView == null || !pageReady) { moveTaskToBack(true); return; }
        webView.evaluateJavascript("window.smileBack ? window.smileBack() : false", value -> {
            if (!"true".equals(value)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onDestroy() {
        uiHandler.removeCallbacksAndMessages(null);
        endCallAudioInternal();
        if (isFinishing()) {
            executor.shutdownNow();
            if (webView != null) { webView.removeJavascriptInterface("Android"); webView.destroy(); }
        }
        super.onDestroy();
    }
}
