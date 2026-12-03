package kr.saseok.app;

import android.app.Activity;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.widget.TextView;

/** The ringing screen, over the lock screen: who is calling, 거절 and 받기. */
public class IncomingCallActivity extends Activity {
    private final Handler handler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setContentView(R.layout.activity_incoming_call);
        IncomingCall.watch(this);
        show(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        show(intent);
    }

    private void show(Intent intent) {
        String ring = intent.getStringExtra(IncomingCall.EXTRA_RING);
        String room = intent.getStringExtra(IncomingCall.EXTRA_ROOM);
        ((TextView) findViewById(R.id.incoming_name)).setText(intent.getStringExtra(IncomingCall.EXTRA_NAME));
        findViewById(R.id.incoming_answer).setOnClickListener(view -> {
            Intent answer = IncomingCall.answerIntent(this, ring, room);
            IncomingCall.stop(this);
            startActivity(answer);
            finish();
        });
        findViewById(R.id.incoming_decline).setOnClickListener(view -> {
            sendBroadcast(IncomingCall.put(new Intent(this, CallActionReceiver.class).setAction(IncomingCall.ACTION_DECLINE), ring, room, null));
            finish();
        });
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(this::finish, IncomingCall.RING_MS);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
