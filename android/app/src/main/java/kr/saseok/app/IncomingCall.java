package kr.saseok.app;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;

import java.lang.ref.WeakReference;

/**
 * A scheduled call from a character (2026-12-03): the phone rings with the system ringtone until the member answers or
 * declines, or for RING_MS. On a locked or sleeping phone the call screen (IncomingCallActivity) comes up when the
 * member allows full-screen notifications; otherwise it is a notification with 받기 and 거절.
 */
final class IncomingCall {
    static final String ACTION_ANSWER = "kr.saseok.app.ANSWER_CALL";
    static final String ACTION_DECLINE = "kr.saseok.app.DECLINE_CALL";
    static final String EXTRA_RING = "saseok.ring";
    static final String EXTRA_ROOM = "saseok.room";
    static final String EXTRA_NAME = "saseok.name";
    static final long RING_MS = 45_000;
    private static final String CHANNEL_ID = "saseok-incoming-call";
    private static final int NOTIFICATION_ID = 4102;
    private static WeakReference<Activity> screen = new WeakReference<>(null);

    private IncomingCall() {}

    static void show(Context context, String ring, String room, String name) {
        if (ring == null || room == null) return;
        // Already on a call: this one goes unanswered.
        if (CallForegroundService.running) return;
        String caller = name == null || name.isEmpty() ? "사석" : name;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.getNotificationChannel(CHANNEL_ID) == null) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "걸려 온 전화", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("캐릭터가 걸어 오는 전화");
            channel.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            channel.enableVibration(true);
            channel.setVibrationPattern(new long[] { 0, 800, 900 });
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(channel);
        }
        int flags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent full = PendingIntent.getActivity(context, 1, put(new Intent(context, IncomingCallActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION), ring, room, caller), flags);
        PendingIntent answer = PendingIntent.getActivity(context, 2, answerIntent(context, ring, room), flags);
        PendingIntent decline = PendingIntent.getBroadcast(context, 3, put(new Intent(context, CallActionReceiver.class)
            .setAction(ACTION_DECLINE), ring, room, caller), flags);
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_saseok)
            .setContentTitle(caller)
            .setContentText("전화가 왔어요")
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setTimeoutAfter(RING_MS)
            .setFullScreenIntent(full, true)
            .setContentIntent(full);
        try {
            Person person = new Person.Builder().setName(caller).setImportant(true).build();
            notify(manager, builder.setStyle(NotificationCompat.CallStyle.forIncomingCall(person, decline, answer)).build());
        } catch (RuntimeException error) {
            // A phone that refuses the call style still rings, with plain buttons.
            Log.w("saseok", "call style refused", error);
            notify(manager, builder.setStyle(null).addAction(0, "거절", decline).addAction(0, "받기", answer).build());
        }
    }

    private static void notify(NotificationManager manager, Notification notification) {
        // The ringtone repeats until the notification is answered, declined or timed out.
        notification.flags |= Notification.FLAG_INSISTENT;
        manager.notify(NOTIFICATION_ID, notification);
    }

    static Intent answerIntent(Context context, String ring, String room) {
        return put(new Intent(context, MainActivity.class).setAction(ACTION_ANSWER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP), ring, room, null);
    }

    static Intent put(Intent intent, String ring, String room, String name) {
        intent.putExtra(EXTRA_RING, ring);
        intent.putExtra(EXTRA_ROOM, room);
        if (name != null) intent.putExtra(EXTRA_NAME, name);
        return intent;
    }

    static void watch(Activity activity) {
        screen = new WeakReference<>(activity);
    }

    /** Stops the ringing and closes the call screen. */
    static void stop(Context context) {
        ((NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NOTIFICATION_ID);
        Activity open = screen.get();
        if (open != null) open.finish();
        screen = new WeakReference<>(null);
    }
}
