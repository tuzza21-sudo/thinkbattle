package kr.saseok.app;

import androidx.annotation.NonNull;

import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * The app's Firebase messages (it takes the place of the push plugin's service, see the manifest): an incoming call is
 * rung by the app's own code, so it works while the page is not running; everything else goes on to the plugin.
 */
public class SaseokMessagingService extends MessagingService {
    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        Map<String, String> data = message.getData();
        if ("incoming_call".equals(data.get("type"))) {
            IncomingCall.show(this, data.get("ring"), data.get("room"), data.get("name"));
            return;
        }
        super.onMessageReceived(message);
    }
}
