package kr.saseok.app;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The plugin that keeps a call alive with the screen off (it is ours, so `cap sync` does not find it).
        registerPlugin(CallKeepAlivePlugin.class);
        registerPlugin(IncomingCallPlugin.class);
        super.onCreate(savedInstanceState);
        answerCall(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        answerCall(intent);
    }

    /** 받기 on a ringing call: the app comes up over the lock screen and the page puts the call through. */
    private void answerCall(Intent intent) {
        if (intent == null || !IncomingCall.ACTION_ANSWER.equals(intent.getAction())) return;
        // Reopened from the recent apps, the old intent comes again: that call is over.
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        intent.setAction(Intent.ACTION_MAIN);
        IncomingCall.stop(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        IncomingCallPlugin.answered(intent.getStringExtra(IncomingCall.EXTRA_RING), intent.getStringExtra(IncomingCall.EXTRA_ROOM));
    }
}
