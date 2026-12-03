package kr.saseok.app;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** What the page needs for scheduled calls (src/lib/appIncomingCall.ts): the answered call, and the permissions. */
@CapacitorPlugin(name = "IncomingCall")
public class IncomingCallPlugin extends Plugin {
    private static String pendingRing;
    private static String pendingRoom;
    private static IncomingCallPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    /** 받기 was pressed: kept until the page takes it (the app may only be starting). */
    static void answered(String ring, String room) {
        pendingRing = ring;
        pendingRoom = room;
        if (instance != null) instance.notifyListeners("callAccepted", new JSObject());
    }

    @PluginMethod
    public void takePendingCall(PluginCall call) {
        JSObject result = new JSObject();
        if (pendingRing != null) {
            result.put("ring", pendingRing);
            result.put("room", pendingRoom);
        }
        pendingRing = null;
        pendingRoom = null;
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
