package kr.saseok.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * start() / stop() the foreground service that keeps a call alive with the screen off (CallForegroundService), and
 * speaker() for the call's sound (2026-12-05).
 *
 * A page that holds the microphone puts Android in communication mode, where sound goes to the earpiece at call volume:
 * so the page let the microphone go while the character spoke, and the member could not cut in by voice. With speaker()
 * the call keeps the microphone open the whole time like a phone call on speaker: the sound goes to the loudspeaker
 * (a headset or Bluetooth device, when one is connected, is left to the system), the volume keys set the call volume,
 * and the phone's own echo cancelling keeps the character's voice out of the microphone. stop() puts everything back.
 */
@CapacitorPlugin(name = "CallKeepAlive")
public class CallKeepAlivePlugin extends Plugin {
    // The call volume is raised to at least this share of its maximum while a call is on, and put back after it.
    private static final float MIN_CALL_VOLUME = 0.7f;
    private boolean speakerOn;
    private int savedMode;
    private int savedVolume = -1;

    @PluginMethod
    public void start(PluginCall call) {
        try {
            Context context = getContext();
            ContextCompat.startForegroundService(context, new Intent(context, CallForegroundService.class));
            call.resolve();
        } catch (Exception error) {
            // For example a start while the app is not on the screen: the call still works while it is.
            call.reject("The call service could not start: " + error.getMessage());
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context context = getContext();
        context.stopService(new Intent(context, CallForegroundService.class));
        restoreAudio();
        call.resolve();
    }

    /** { on: true } routes the call to the loudspeaker in communication mode; { on: false } puts the sound back. */
    @PluginMethod
    public void speaker(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", true));
        try {
            if (on) routeToSpeaker(); else restoreAudio();
            JSObject result = new JSObject();
            result.put("on", speakerOn);
            call.resolve(result);
        } catch (Exception error) {
            restoreAudio();
            call.reject("The call sound could not be set: " + error.getMessage());
        }
    }

    private AudioManager audio() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    private void routeToSpeaker() {
        AudioManager audio = audio();
        if (!speakerOn) {
            savedMode = audio.getMode();
            int max = audio.getStreamMaxVolume(AudioManager.STREAM_VOICE_CALL);
            int current = audio.getStreamVolume(AudioManager.STREAM_VOICE_CALL);
            int floor = Math.round(max * MIN_CALL_VOLUME);
            savedVolume = current < floor ? current : -1;
            if (current < floor) audio.setStreamVolume(AudioManager.STREAM_VOICE_CALL, floor, 0);
        }
        audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
        if (!headsetConnected(audio)) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                for (AudioDeviceInfo device : audio.getAvailableCommunicationDevices()) {
                    if (device.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) { audio.setCommunicationDevice(device); break; }
                }
            } else {
                audio.setSpeakerphoneOn(true);
            }
        }
        Activity activity = getActivity();
        if (activity != null) activity.runOnUiThread(() -> activity.setVolumeControlStream(AudioManager.STREAM_VOICE_CALL));
        speakerOn = true;
    }

    private void restoreAudio() {
        if (!speakerOn) return;
        speakerOn = false;
        AudioManager audio = audio();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) audio.clearCommunicationDevice();
        else audio.setSpeakerphoneOn(false);
        audio.setMode(savedMode == AudioManager.MODE_IN_COMMUNICATION ? AudioManager.MODE_NORMAL : savedMode);
        if (savedVolume >= 0) audio.setStreamVolume(AudioManager.STREAM_VOICE_CALL, savedVolume, 0);
        savedVolume = -1;
        Activity activity = getActivity();
        if (activity != null) activity.runOnUiThread(() -> activity.setVolumeControlStream(AudioManager.USE_DEFAULT_STREAM_TYPE));
    }

    private static boolean headsetConnected(AudioManager audio) {
        for (AudioDeviceInfo device : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            switch (device.getType()) {
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case AudioDeviceInfo.TYPE_USB_HEADSET:
                case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                    return true;
                default:
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && device.getType() == AudioDeviceInfo.TYPE_BLE_HEADSET) return true;
            }
        }
        return false;
    }

    @Override
    protected void handleOnDestroy() {
        restoreAudio();
        super.handleOnDestroy();
    }
}
