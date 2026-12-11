package com.laughloom.app.plugins

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * LaughTimer — THE LIGHT as an Android foreground service.
 *
 * startLight(slotMillis) starts LightService with a PARTIAL_WAKE_LOCK, a
 * persistent notification, and exact zone boundaries at 0.7S / 0.9S / S.
 * Each boundary fires a haptic pattern and emits lightZone {zone} to JS.
 * stopLight() tears down the service, the wake lock and the notification.
 */
@CapacitorPlugin(name = "LaughTimer")
class LaughTimerPlugin : Plugin() {

    override fun load() {
        super.load()
        emitZone(this)
    }

    @PluginMethod
    fun startLight(call: PluginCall) {
        val slotMillis = call.getLong("slotMillis") ?: 300_000L
        if (slotMillis < 30_000L) {
            call.reject("slotMillis must be at least 30000")
            return
        }
        val intent = Intent(context, LightService::class.java).apply {
            putExtra(LightService.EXTRA_SLOT_MS, slotMillis)
            putExtra(LightService.EXTRA_BASE, System.currentTimeMillis())
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(intent)
        } else {
            context.startService(intent)
        }
        val result = JSObject()
        result.put("running", true)
        result.put("slotMillis", slotMillis)
        result.put("zone", "green")
        call.resolve(result)
    }

    @PluginMethod
    fun stopLight(call: PluginCall) {
        context.stopService(Intent(context, LightService::class.java))
        val result = JSObject()
        result.put("running", false)
        call.resolve(result)
    }

    @PluginMethod
    fun lightStatus(call: PluginCall) {
        val result = JSObject()
        result.put("running", LightService.isRunning)
        result.put("zone", LightService.currentZone)
        result.put("elapsedMillis", LightService.elapsedMillis())
        call.resolve(result)
    }

    companion object {
        /** Wired by [LightService] so zone boundaries reach the web layer. */
        var zoneSink: ((String, Long) -> Unit)? = null

        fun emitZone(plugin: LaughTimerPlugin) {
            zoneSink = { zone, elapsed ->
                val payload = JSObject()
                payload.put("zone", zone)
                payload.put("elapsedMillis", elapsed)
                plugin.notifyListeners("lightZone", payload)
            }
        }
    }
}

class LightService : Service() {

    private var wakeLock: PowerManager.WakeLock? = null
    private val handler = Handler(Looper.getMainLooper())
    private var slotMillis = 300_000L
    private var baseTime = 0L
    private var lastZone = "green"
    private var ticker: Runnable? = null

    override fun onCreate() {
        super.onCreate()
        isRunning = true
        createChannel()
        startForeground(NOTIF_ID, buildNotification("GREEN", 0L))
        acquireWakeLock()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        slotMillis = intent?.getLongExtra(EXTRA_SLOT_MS, 300_000L) ?: 300_000L
        baseTime = intent?.getLongExtra(EXTRA_BASE, System.currentTimeMillis()) ?: System.currentTimeMillis()
        startWall = baseTime
        lastZone = "green"
        currentZone = "green"
        emit("green")
        startTicker()
        return START_STICKY
    }

    private fun startTicker() {
        ticker?.let { handler.removeCallbacks(it) }
        ticker = object : Runnable {
            override fun run() {
                val elapsed = elapsedMillis()
                val ratio = if (slotMillis <= 0) 1.0 else elapsed.toDouble() / slotMillis.toDouble()
                val zone = when {
                    ratio >= 1.0 -> "blackout"
                    ratio >= 0.9 -> "red"
                    ratio >= 0.7 -> "yellow"
                    else -> "green"
                }
                if (zone != lastZone) {
                    lastZone = zone
                    currentZone = zone
                    vibrateFor(zone)
                    emit(zone)
                    updateNotification(zone, elapsed)
                }
                if (zone == "blackout") {
                    ticker?.let { handler.removeCallbacks(it) }
                    return
                }
                handler.postDelayed(this, 200L)
            }
        }
        handler.post(ticker!!)
    }

    private fun emit(zone: String) {
        LaughTimerPlugin.zoneSink?.invoke(zone, elapsedMillis())
    }

    private fun vibrateFor(zone: String) {
        val vibrator = vibrator()
        if (!vibrator.hasVibrator()) return
        val pattern = when (zone) {
            "yellow" -> longArrayOf(0, 60, 60, 60)
            "red" -> longArrayOf(0, 220)
            "blackout" -> longArrayOf(0, 320, 120, 320)
            else -> longArrayOf(0, 40)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1))
        } else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(pattern, -1)
        }
    }

    private fun vibrator(): Vibrator {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
    }

    private fun acquireWakeLock() {
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "LaughLoom::LightTimer").apply {
            setReferenceCounted(false)
            acquire(slotMillis + 60_000L)
        }
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "Stage light timer", NotificationManager.IMPORTANCE_LOW)
            )
        }
    }

    private fun buildNotification(zone: String, elapsed: Long): android.app.Notification {
        val open = packageManager.getLaunchIntentForPackage(packageName)
        val contentIntent = PendingIntent.getActivity(
            this,
            0,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val remaining = (slotMillis - elapsed).coerceAtLeast(0L)
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("THE LIGHT · ${zone.uppercase()}")
            .setContentText("${remaining / 1000}s left in the slot")
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setWhen(System.currentTimeMillis() - elapsed)
            .setUsesChronometer(true)
            .setContentIntent(contentIntent)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    private fun updateNotification(zone: String, elapsed: Long) {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIF_ID, buildNotification(zone, elapsed))
    }

    override fun onDestroy() {
        ticker?.let { handler.removeCallbacks(it) }
        ticker = null
        wakeLock?.let { if (it.isHeld) it.release() }
        wakeLock = null
        isRunning = false
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val EXTRA_SLOT_MS = "slotMillis"
        const val EXTRA_BASE = "base"
        private const val CHANNEL_ID = "laughloom-light"
        private const val NOTIF_ID = 5901

        @Volatile var isRunning: Boolean = false
        @Volatile var currentZone: String = "green"

        @Volatile private var startWall: Long = 0L

        fun elapsedMillis(): Long {
            return if (startWall <= 0L) 0L else System.currentTimeMillis() - startWall
        }
    }
}
