package com.smile.messenger;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

/** Restores the persistent connection after the phone restarts, if a user is signed in. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String token = ServerFinder.prefs(context).getString("token", "");
        if (token == null || token.isEmpty() || ServerFinder.getSavedServerUrl(context).isEmpty()) return;
        try {
            ContextCompat.startForegroundService(context, new Intent(context, ChatService.class));
        } catch (Exception ignored) {
            // Newer Android versions may defer dataSync start until the first unlock/app launch.
        }
    }
}
