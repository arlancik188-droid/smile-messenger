package com.smile.messenger;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.util.Log;

import androidx.core.app.NotificationCompat;

import org.json.JSONObject;

import java.net.URLEncoder;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import io.socket.client.IO;
import io.socket.client.Socket;

/** Keeps Socket.IO alive and turns realtime events into native WhatsApp-like notifications. */
public class ChatService extends Service {
    public static final String CHANNEL_SERVICE = "smile_service";
    public static final String CHANNEL_MESSAGES = "smile_messages";
    public static final String CHANNEL_CALLS = "smile_calls";
    private static final String ACTION_REJECT_CALL = "com.smile.messenger.REJECT_CALL";
    private static final int SERVICE_NOTIFICATION_ID = 41;
    private static final String TAG = "SmileService";
    private static final Map<String, Integer> CALL_NOTIFICATIONS = new ConcurrentHashMap<>();

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Socket socket;
    private String socketToken = "";
    private String socketServer = "";
    private boolean running;
    private boolean authBlocked;
    private ConnectivityManager connectivityManager;
    private ConnectivityManager.NetworkCallback networkCallback;
    private PowerManager.WakeLock callWakeLock;

    private final Runnable watchdog = new Runnable() {
        @Override public void run() {
            if (!running) return;
            ensureSocket();
            handler.postDelayed(this, 20000);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        running = true;
        createChannels();
        startAsForeground("Подключаю…");
        registerNetworkCallback();
        handler.postDelayed(watchdog, 20000);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_REJECT_CALL.equals(intent.getAction())) {
            String callId = intent.getStringExtra("call_id");
            if (socket != null && socket.connected() && callId != null) {
                try {
                    JSONObject payload = new JSONObject();
                    payload.put("callId", callId);
                    socket.emit("call:reject", payload);
                } catch (Exception ignored) {}
            }
            cancelCall(callId);
            return START_STICKY;
        }
        if (!running) {
            running = true;
            createChannels();
            startAsForeground("Подключаю…");
        }
        ensureSocket();
        handler.removeCallbacks(watchdog);
        handler.postDelayed(watchdog, 20000);
        return START_STICKY;
    }

    private synchronized void ensureSocket() {
        SharedPreferences preferences = ServerFinder.prefs(this);
        String token = preferences.getString("token", "");
        String server = ServerFinder.getSavedServerUrl(this);
        if (token == null || token.isEmpty()) { stopSelf(); return; }
        if (preferences.getBoolean("password_change_required", false)) {
            updateServiceNotification("Открой Smile и установи новый пароль");
            return;
        }
        if (authBlocked && token.equals(socketToken)) return;
        if (!token.equals(socketToken)) authBlocked = false;
        if (server.isEmpty()) { updateServiceNotification("Открой Smile, чтобы найти сервер"); return; }

        if (socket != null && token.equals(socketToken) && server.equals(socketServer)) {
            if (!socket.connected()) socket.connect();
            return;
        }
        closeSocket();
        try {
            IO.Options options = new IO.Options();
            options.forceNew = true;
            options.multiplex = false;
            options.reconnection = true;
            options.reconnectionAttempts = Integer.MAX_VALUE;
            options.reconnectionDelay = 800;
            options.reconnectionDelayMax = 8000;
            options.timeout = 20000;
            options.auth = Collections.singletonMap("token", token);
            options.query = "token=" + URLEncoder.encode(token, "UTF-8");
            socket = IO.socket(server, options);
            socketToken = token;
            socketServer = server;

            socket.on(Socket.EVENT_CONNECT, args -> updateServiceNotification("Сообщения и звонки на связи"));
            socket.on(Socket.EVENT_DISCONNECT, args -> updateServiceNotification("Переподключаю…"));
            socket.on(Socket.EVENT_CONNECT_ERROR, this::onConnectError);
            socket.on("auth:revoked", this::onAuthRevoked);
            socket.on("msg:new", this::onMessage);
            socket.on("friend:added", this::onFriendAdded);
            socket.on("call:invite", this::onCallInvite);
            socket.on("call:accept", args -> cancelCallFromArgs(args));
            socket.on("call:reject", args -> cancelCallFromArgs(args));
            socket.on("call:end", args -> cancelCallFromArgs(args));
            socket.connect();
        } catch (Exception error) {
            Log.w(TAG, "Socket setup failed", error);
            updateServiceNotification("Повторю подключение через несколько секунд");
        }
    }

    private void onConnectError(Object[] args) {
        String detail = args.length > 0 && args[0] != null ? String.valueOf(args[0]).toLowerCase(Locale.ROOT) : "";
        boolean passwordRequired = detail.contains("password_change_required");
        boolean revoked = detail.contains("unauthorized") || detail.contains("account_blocked");
        if (!passwordRequired && !revoked) {
            updateServiceNotification("Жду сеть или пробуждение сервера");
            return;
        }
        final String failedToken = socketToken;
        authBlocked = true;
        closeSocket();
        if (passwordRequired) {
            ServerFinder.prefs(this).edit().putBoolean("password_change_required", true).apply();
            updateServiceNotification("Открой Smile и установи новый пароль");
            return;
        }
        // A same-device voluntary password change briefly disconnects the old token.
        // Give Bridge.saveToken() time to publish its replacement before clearing anything.
        handler.postDelayed(() -> {
            SharedPreferences preferences = ServerFinder.prefs(this);
            String current = preferences.getString("token", "");
            if (failedToken.equals(current)) preferences.edit().putString("token", "").apply();
            if (failedToken.equals(socketToken)) {
                cancelCallNotifications(this);
                stopSelf();
            }
        }, 750);
    }

    private void onAuthRevoked(Object[] args) {
        String reason = args.length > 0 && args[0] instanceof JSONObject
                ? ((JSONObject) args[0]).optString("reason", "") : "";
        if ("password_changed".equals(reason)) return;
        authBlocked = true;
        closeSocket();
        cancelCallNotifications(this);
        ServerFinder.prefs(this).edit().putString("token", "").apply();
        stopSelf();
    }

    private void onMessage(Object[] args) {
        if (args.length == 0 || !(args[0] instanceof JSONObject) || MainActivity.visible) return;
        JSONObject envelope = (JSONObject) args[0];
        JSONObject message = envelope.optJSONObject("message");
        if (message == null) return;
        String chatId = envelope.optString("chatId");
        String from = message.optString("from", "Smile");
        String myNick = ServerFinder.prefs(this).getString("nick", "");
        if (!myNick.isEmpty() && myNick.equalsIgnoreCase(from)) return;
        String type = message.optString("type", "text");
        String text;
        switch (type) {
            case "round": text = "🎥 Видеокружок"; break;
            case "photo": text = "📷 Фото"; break;
            case "video": text = "🎬 Видео"; break;
            case "voice": text = "🎙 Голосовое сообщение"; break;
            case "audio": text = "🎵 Аудио"; break;
            case "file": text = "📎 " + message.optString("fileName", "Файл"); break;
            case "system": text = message.optString("text"); break;
            default: text = message.optString("text", "Новое сообщение");
        }
        if (text.isEmpty()) text = "Новое сообщение";

        Intent open = new Intent(this, MainActivity.class)
                .setAction("smile.chat." + chatId)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("smile_chat_id", chatId);
        PendingIntent content = pendingActivity(chatId.hashCode(), open);
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_MESSAGES)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(Color.rgb(139, 92, 246))
                .setContentTitle(from)
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setContentIntent(content)
                .setAutoCancel(true)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .setGroup("smile_chat_messages")
                .setWhen(message.optLong("ts", System.currentTimeMillis()))
                .build();
        int id = 10000 + (chatId.hashCode() & 0x3fffffff);
        manager().notify(id, notification);
    }

    private void onFriendAdded(Object[] args) {
        if (args.length == 0 || !(args[0] instanceof JSONObject) || MainActivity.visible) return;
        JSONObject data = (JSONObject) args[0];
        String nick = data.optString("nick", "Новый друг");
        Intent open = new Intent(this, MainActivity.class).setAction("smile.friend." + nick);
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_MESSAGES)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("Новый друг в Smile 😊")
                .setContentText(nick + " добавил(а) тебя — можно писать сразу")
                .setContentIntent(pendingActivity(nick.hashCode(), open))
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .build();
        manager().notify(7000 + (nick.hashCode() & 0x1fff), notification);
    }

    private void onCallInvite(Object[] args) {
        if (args.length == 0 || !(args[0] instanceof JSONObject) || MainActivity.visible) return;
        JSONObject data = (JSONObject) args[0];
        String from = data.optString("from", "Друг");
        String callId = data.optString("callId", String.valueOf(System.currentTimeMillis()));
        boolean video = data.optBoolean("video", false);
        showIncomingCall(from, video, callId);
    }

    private void showIncomingCall(String from, boolean video, String callId) {
        cancelCall(callId);
        int notificationId = 500000 + (callId.hashCode() & 0x3fffffff);
        CALL_NOTIFICATIONS.put(callId, notificationId);

        Intent fullScreen = new Intent(this, MainActivity.class)
                .setAction("smile.incoming." + callId)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("smile_call_from", from)
                .putExtra("smile_call_video", video)
                .putExtra("smile_call_id", callId);
        PendingIntent openIntent = pendingActivity(callId.hashCode(), fullScreen);

        Intent reject = new Intent(this, ChatService.class)
                .setAction(ACTION_REJECT_CALL)
                .putExtra("call_id", callId);
        PendingIntent rejectIntent = PendingIntent.getService(this, callId.hashCode() ^ 0x55aa, reject,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Uri ringtone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        long[] vibration = {0, 650, 450, 650, 450, 900};
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_CALLS)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(Color.rgb(255, 45, 85))
                .setContentTitle(video ? "📹 Входящий видеозвонок" : "📞 Входящий звонок")
                .setContentText(from + " • Smile")
                .setStyle(new NotificationCompat.BigTextStyle().bigText(from + " звонит тебе в Smile"))
                .setContentIntent(openIntent)
                .setFullScreenIntent(openIntent, true)
                .addAction(0, "✕ Отклонить", rejectIntent)
                .addAction(0, "Ответить в Smile", openIntent)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setAutoCancel(false)
                .setSound(ringtone)
                .setVibrate(vibration)
                .setLights(Color.MAGENTA, 600, 600)
                .build();
        notification.flags |= Notification.FLAG_INSISTENT;
        manager().notify(notificationId, notification);
        acquireCallWakeLock();
        handler.postDelayed(() -> cancelCall(callId), 50000);
    }

    private void cancelCallFromArgs(Object[] args) {
        if (args.length > 0 && args[0] instanceof JSONObject) cancelCall(((JSONObject) args[0]).optString("callId"));
    }

    private void cancelCall(String callId) {
        if (callId == null) return;
        Integer id = CALL_NOTIFICATIONS.remove(callId);
        if (id != null) manager().cancel(id);
        if (CALL_NOTIFICATIONS.isEmpty()) releaseCallWakeLock();
    }

    public static void cancelCallNotifications(Context context) {
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        for (Integer id : CALL_NOTIFICATIONS.values()) manager.cancel(id);
        CALL_NOTIFICATIONS.clear();
        // Also clear a call notification restored after a process recreation.
        if (Build.VERSION.SDK_INT >= 23) {
            StatusBarNotification[] active = manager.getActiveNotifications();
            for (StatusBarNotification item : active) {
                if (item.getId() >= 500000 && item.getNotification().category != null
                        && item.getNotification().category.equals(Notification.CATEGORY_CALL)) manager.cancel(item.getId());
            }
        }
    }

    private void acquireCallWakeLock() {
        releaseCallWakeLock();
        PowerManager power = (PowerManager) getSystemService(POWER_SERVICE);
        callWakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "smile:incoming-call");
        callWakeLock.setReferenceCounted(false);
        callWakeLock.acquire(60000);
    }

    private void releaseCallWakeLock() {
        if (callWakeLock != null) {
            try { if (callWakeLock.isHeld()) callWakeLock.release(); } catch (Exception ignored) {}
            callWakeLock = null;
        }
    }

    private PendingIntent pendingActivity(int requestCode, Intent intent) {
        return PendingIntent.getActivity(this, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void createChannels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationChannel service = new NotificationChannel(CHANNEL_SERVICE, "Smile на связи", NotificationManager.IMPORTANCE_MIN);
        service.setDescription("Ненавязчивый значок, который держит сообщения и звонки на связи");
        service.setShowBadge(false);
        service.setSound(null, null);
        service.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);

        NotificationChannel messages = new NotificationChannel(CHANNEL_MESSAGES, "Сообщения Smile", NotificationManager.IMPORTANCE_HIGH);
        messages.setDescription("Новые сообщения и друзья");
        messages.enableVibration(true);
        messages.setVibrationPattern(new long[]{0, 180, 90, 180});
        messages.enableLights(true);
        messages.setLightColor(Color.rgb(139, 92, 246));

        NotificationChannel calls = new NotificationChannel(CHANNEL_CALLS, "Звонки Smile", NotificationManager.IMPORTANCE_HIGH);
        calls.setDescription("Полноэкранные входящие аудио- и видеозвонки");
        AudioAttributes audio = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        calls.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), audio);
        calls.enableVibration(true);
        calls.setVibrationPattern(new long[]{0, 650, 450, 650, 450, 900});
        calls.setBypassDnd(true);
        calls.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);

        manager().createNotificationChannel(service);
        manager().createNotificationChannel(messages);
        manager().createNotificationChannel(calls);
    }

    private void startAsForeground(String text) {
        Notification notification = serviceNotification(text);
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(SERVICE_NOTIFICATION_ID, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        } else {
            startForeground(SERVICE_NOTIFICATION_ID, notification);
        }
    }

    private void updateServiceNotification(String text) {
        if (running) manager().notify(SERVICE_NOTIFICATION_ID, serviceNotification(text));
    }

    private Notification serviceNotification(String text) {
        Intent open = new Intent(this, MainActivity.class).setAction("smile.service.open");
        return new NotificationCompat.Builder(this, CHANNEL_SERVICE)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("Smile подключено")
                .setContentText(text)
                .setContentIntent(pendingActivity(41, open))
                .setOngoing(true)
                .setShowWhen(false)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .build();
    }

    private void registerNetworkCallback() {
        connectivityManager = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        if (connectivityManager == null) return;
        networkCallback = new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network network) { handler.post(ChatService.this::ensureSocket); }
            @Override public void onLost(Network network) { updateServiceNotification("Жду появления сети…"); }
        };
        try { connectivityManager.registerDefaultNetworkCallback(networkCallback); } catch (Exception ignored) {}
    }

    private NotificationManager manager() { return (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE); }

    private synchronized void closeSocket() {
        if (socket != null) {
            try { socket.off(); socket.disconnect(); } catch (Exception ignored) {}
            socket = null;
        }
    }

    @Override
    public void onDestroy() {
        running = false;
        handler.removeCallbacksAndMessages(null);
        closeSocket();
        releaseCallWakeLock();
        if (connectivityManager != null && networkCallback != null) {
            try { connectivityManager.unregisterNetworkCallback(networkCallback); } catch (Exception ignored) {}
        }
        stopForeground(true);
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
