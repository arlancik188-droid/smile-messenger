package com.smile.messenger;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Finds a live Smile backend without ever asking the user during normal startup. */
public final class ServerFinder {
    public static final String DEFAULT_SERVER_URL = BuildConfig.DEFAULT_SERVER_URL;
    private static final String TAG = "SmileServer";
    private static final String PREFS = "smile_native";
    private static final String LAST_SERVER = "last_server_url";
    private static final String MANUAL_SERVER = "manual_server_url";

    private ServerFinder() {}

    public static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static String getSavedServerUrl(Context context) {
        String manual = prefs(context).getString(MANUAL_SERVER, "");
        String last = prefs(context).getString(LAST_SERVER, "");
        if (isHttpUrl(last)) return normalize(last);
        if (isHttpUrl(manual)) return normalize(manual);
        return isHttpUrl(DEFAULT_SERVER_URL) ? normalize(DEFAULT_SERVER_URL) : "";
    }

    public static void rememberServer(Context context, String url) {
        prefs(context).edit().putString(LAST_SERVER, normalize(url)).apply();
    }

    public static void rememberManualServer(Context context, String url) {
        prefs(context).edit().putString(MANUAL_SERVER, normalize(url)).putString(LAST_SERVER, normalize(url)).apply();
    }

    public static String normalize(String raw) {
        if (raw == null) return "";
        String value = raw.trim();
        if (value.isEmpty()) return "";
        if (!value.matches("(?i)^https?://.*")) value = "https://" + value;
        while (value.endsWith("/")) value = value.substring(0, value.length() - 1);
        return value;
    }

    public static boolean isHttpUrl(String raw) {
        try {
            Uri uri = Uri.parse(normalize(raw));
            String scheme = uri.getScheme();
            return ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))
                    && uri.getHost() != null && uri.getUserInfo() == null;
        } catch (Exception error) {
            return false;
        }
    }

    public static String findWorkingServer(Context context, boolean refreshConfig) {
        List<String> candidates = discoverCandidates(context, refreshConfig);
        for (int i = 0; i < candidates.size(); i++) {
            String candidate = candidates.get(i);
            // A free Render instance may need ~30 seconds to wake on its first request.
            int readTimeout = i == 0 ? 42000 : 14000;
            if (checkServer(candidate, readTimeout)) {
                rememberServer(context, candidate);
                return candidate;
            }
        }
        return "";
    }

    public static List<String> discoverCandidates(Context context, boolean refreshConfig) {
        Set<String> urls = new LinkedHashSet<>();
        if (refreshConfig) {
            String[] mirrors = {BuildConfig.CONFIG_URL_1, BuildConfig.CONFIG_URL_2};
            for (String mirror : mirrors) {
                if (mirror == null || mirror.trim().isEmpty()) continue;
                try {
                    String json = fetchText(asDirectConfigUrl(mirror.trim()), 5000, 6500, 65536);
                    JSONObject config = new JSONObject(json);
                    JSONArray servers = config.optJSONArray("servers");
                    if (servers != null) {
                        for (int i = 0; i < servers.length(); i++) addIfValid(urls, servers.optString(i));
                    }
                    addIfValid(urls, config.optString("url", ""));
                    addIfValid(urls, config.optString("server", ""));
                    if (!urls.isEmpty()) break; // first healthy mirror answered
                } catch (Exception error) {
                    Log.w(TAG, "Config mirror unavailable: " + error.getClass().getSimpleName());
                }
            }
        }
        SharedPreferences preferences = prefs(context);
        addIfValid(urls, preferences.getString(LAST_SERVER, ""));
        addIfValid(urls, preferences.getString(MANUAL_SERVER, ""));
        addIfValid(urls, DEFAULT_SERVER_URL);
        return new ArrayList<>(urls);
    }

    private static void addIfValid(Set<String> target, String value) {
        if (isHttpUrl(value)) target.add(normalize(value));
    }

    private static String asDirectConfigUrl(String value) {
        Uri uri = Uri.parse(value);
        if ("drive.google.com".equalsIgnoreCase(uri.getHost())) {
            List<String> parts = uri.getPathSegments();
            int fileIndex = parts.indexOf("d");
            if (fileIndex >= 0 && fileIndex + 1 < parts.size()) {
                return "https://drive.google.com/uc?export=download&id=" + parts.get(fileIndex + 1);
            }
        }
        return value;
    }

    public static boolean checkServer(String baseUrl, int readTimeoutMs) {
        if (!isHttpUrl(baseUrl)) return false;
        HttpURLConnection connection = null;
        try {
            URL endpoint = new URL(normalize(baseUrl) + "/api/stats");
            connection = (HttpURLConnection) endpoint.openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(6000);
            connection.setReadTimeout(readTimeoutMs);
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("User-Agent", "Smile-Android/1.0");
            int status = connection.getResponseCode();
            if (status < 200 || status >= 300) return false;
            String body = fetchBody(connection, 16384);
            return new JSONObject(body).has("users");
        } catch (Exception error) {
            Log.d(TAG, "Not live yet: " + normalize(baseUrl) + " (" + error.getClass().getSimpleName() + ")");
            return false;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private static String fetchText(String url, int connectTimeout, int readTimeout, int limit) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        try {
            connection.setConnectTimeout(connectTimeout);
            connection.setReadTimeout(readTimeout);
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("Accept", "application/json,text/plain,*/*");
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) throw new IllegalStateException("HTTP " + connection.getResponseCode());
            return fetchBody(connection, limit);
        } finally {
            connection.disconnect();
        }
    }

    private static String fetchBody(HttpURLConnection connection, int limit) throws Exception {
        InputStream stream = connection.getInputStream();
        try (InputStream input = stream; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[2048];
            int total = 0;
            int count;
            while ((count = input.read(buffer)) != -1) {
                total += count;
                if (total > limit) throw new IllegalStateException("Response too large");
                output.write(buffer, 0, count);
            }
            return output.toString(StandardCharsets.UTF_8.name());
        }
    }
}
