package kr.saseok.app;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private String answerRing;
    private String answerRoom;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Stash 받기 extras before the bridge starts so a cold start cannot lose them to a race with JS.
        stashAnswer(getIntent());
        // The plugin that keeps a call alive with the screen off (it is ours, so `cap sync` does not find it).
        registerPlugin(CallKeepAlivePlugin.class);
        registerPlugin(IncomingCallPlugin.class);
        if (answerRing != null && answerRoom != null) {
            IncomingCallPlugin.answered(getApplicationContext(), answerRing, answerRoom);
        }
        super.onCreate(savedInstanceState);
        answerCall(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        answerCall(intent);
    }

    private void stashAnswer(Intent intent) {
        if (intent == null || !IncomingCall.ACTION_ANSWER.equals(intent.getAction())) return;
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        answerRing = intent.getStringExtra(IncomingCall.EXTRA_RING);
        answerRoom = intent.getStringExtra(IncomingCall.EXTRA_ROOM);
    }

    /** 받기 on a ringing call: the app comes up over the lock screen and the page puts the call through. */
    private void answerCall(Intent intent) {
        if (intent == null || !IncomingCall.ACTION_ANSWER.equals(intent.getAction())) return;
        // Reopened from the recent apps, the old intent comes again: that call is over.
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String ring = intent.getStringExtra(IncomingCall.EXTRA_RING);
        String room = intent.getStringExtra(IncomingCall.EXTRA_ROOM);
        intent.setAction(Intent.ACTION_MAIN);
        IncomingCall.stop(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        IncomingCallPlugin.answered(getApplicationContext(), ring, room);
    }
}
