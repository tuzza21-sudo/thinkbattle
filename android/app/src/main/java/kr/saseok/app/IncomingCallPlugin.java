package kr.saseok.app;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.WebView;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** What the page needs for scheduled calls (src/lib/appIncomingCall.ts): the answered call, and the permissions. */
@CapacitorPlugin(name = "IncomingCall")
public class IncomingCallPlugin extends Plugin {
    private static final String PREFS = "saseok-incoming-call";
    private static final String KEY_RING = "pending_ring";
    private static final String KEY_ROOM = "pending_room";
    private static String pendingRing;
    private static String pendingRoom;
    private static IncomingCallPlugin instance;

    @Override
    public void load() {
        instance = this;
        // Cold start: 받기 may have stored the call before the bridge was ready.
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (pendingRing == null) pendingRing = prefs.getString(KEY_RING, null);
        if (pendingRoom == null) pendingRoom = prefs.getString(KEY_ROOM, null);
    }

    /** 받기 was pressed: kept until the page takes it (the app may only be starting). */
    static void answered(Context context, String ring, String room) {
        if (ring == null || room == null || ring.isEmpty() || room.isEmpty()) return;
        pendingRing = ring;
        pendingRoom = room;
        context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_RING, ring).putString(KEY_ROOM, room).apply();
        if (instance != null) {
            instance.notifyListeners("callAccepted", new JSObject());
            // Belt-and-suspenders when the JS listener is not attached yet: push the room URL into the WebView.
            instance.bridgeToCall(room, ring);
        }
    }

    private void bridgeToCall(String room, String ring) {
        try {
            WebView web = getBridge() != null ? getBridge().getWebView() : null;
            if (web == null) return;
            String js = "window.dispatchEvent(new CustomEvent('saseok-incoming-call',{detail:{room:"
                + jsonString(room) + ",ring:" + jsonString(ring) + "}}));";
            web.post(() -> web.evaluateJavascript(js, null));
        } catch (RuntimeException ignored) {
            // The page still polls takePendingCall.
        }
    }

    private static String jsonString(String value) {
        return "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    @PluginMethod
    public void takePendingCall(PluginCall call) {
        JSObject result = new JSObject();
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String ring = pendingRing != null ? pendingRing : prefs.getString(KEY_RING, null);
        String room = pendingRoom != null ? pendingRoom : prefs.getString(KEY_ROOM, null);
        if (ring != null && room != null) {
            result.put("ring", ring);
            result.put("room", room);
            pendingRing = null;
            pendingRoom = null;
            prefs.edit().remove(KEY_RING).remove(KEY_ROOM).apply();
        }
        call.resolve(result);
    }

    @PluginMethod
    public void status(PluginCall call) {
        NotificationManager manager = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        JSObject result = new JSObject();
        result.put("fullScreen", Build.VERSION.SDK_INT < 34 || manager.canUseFullScreenIntent());
        result.put("notifications", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        call.resolve(result);
    }

    @PluginMethod
    public void openFullScreenSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 34) {
            getContext().startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                Uri.parse("package:" + getContext().getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
        call.resolve();
    }

    /** The call is over: the app no longer shows over the lock screen. */
    @PluginMethod
    public void endCall(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                getActivity().setShowWhenLocked(false);
                getActivity().setTurnScreenOn(false);
            }
            call.resolve();
        });
    }
}
