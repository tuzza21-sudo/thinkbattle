package kr.saseok.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** 거절: stops the ringing and tells the server, so that the call is not left as missed (api/push.ts). */
public class CallActionReceiver extends BroadcastReceiver {
    private static final String DECLINE_URL = "https://saseok.kr/api/push?action=decline";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!IncomingCall.ACTION_DECLINE.equals(intent.getAction())) return;
        IncomingCall.stop(context);
        String ring = intent.getStringExtra(IncomingCall.EXTRA_RING);
        if (ring == null) return;
        PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL(DECLINE_URL).openConnection();
                connection.setRequestMethod("POST");
                connection.setRequestProperty("Content-Type", "application/json");
                connection.setConnectTimeout(5000);
                connection.setReadTimeout(5000);
                connection.setDoOutput(true);
                try (OutputStream body = connection.getOutputStream()) {
                    body.write(new JSONObject().put("ring", ring).toString().getBytes(StandardCharsets.UTF_8));
                }
                connection.getResponseCode();
                connection.disconnect();
            } catch (Exception error) {
                Log.w("saseok", "decline not sent", error);
            } finally {
                pending.finish();
            }
        }).start();
    }
}
