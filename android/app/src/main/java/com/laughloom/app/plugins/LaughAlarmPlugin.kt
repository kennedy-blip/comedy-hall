package com.laughloom.app.plugins

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import org.json.JSONObject

/**
 * LAUGH-ALARM — exact alarms for show reminders and bucket-call alerts.
 *
 * schedule(id, atMillis, title, body) -> AlarmManager.setExactAndAllowWhileIdle
 * cancel(id)                          -> removes the pending intent + persisted entry
 * boot receiver                       -> reschedules every persisted future alarm
 */
@CapacitorPlugin(name = "LaughAlarm")
class LaughAlarmPlugin : Plugin() {

    @PluginMethod
    fun schedule(call: PluginCall) {
        val id = call.getString("id") ?: run {
            call.reject("id is required")
            return
        }
        val atMillis = call.getLong("atMillis") ?: run {
            call.reject("atMillis is required")
            return
        }
        val title = call.getString("title") ?: "LAUGH LOFT"
        val body = call.getString("body") ?: "You are on soon."
        if (atMillis <= System.currentTimeMillis()) {
            call.reject("atMillis must be in the future")
            return
        }

        AlarmStore.upsert(context, AlarmStore.Entry(id, atMillis, title, body))
        alarmManager(context).setExactAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP,
            atMillis,
            pendingIntent(context, id, title, body, id.hashCode())
        )

        val result = JSObject()
        result.put("scheduled", true)
        result.put("id", id)
        result.put("atMillis", atMillis)
        result.put("exact", canScheduleExact())
        call.resolve(result)
    }

    @PluginMethod
    fun cancel(call: PluginCall) {
        val id = call.getString("id") ?: run {
            call.reject("id is required")
            return
        }
        val entry = AlarmStore.find(context, id)
        val pi = PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            Intent(context, LaughAlarmReceiver::class.java).setAction("com.laughloom.app.ALARM").putExtra("id", id),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        alarmManager(context).cancel(pi)
        AlarmStore.remove(context, id)
        val result = JSObject()
        result.put("cancelled", entry != null)
        call.resolve(result)
    }

    @PluginMethod
    fun list(call: PluginCall) {
        val arr = JSONArray()
        for (entry in AlarmStore.all(context)) {
            val obj = JSObject()
            obj.put("id", entry.id)
            obj.put("atMillis", entry.atMillis)
            obj.put("title", entry.title)
            obj.put("body", entry.body)
            arr.put(obj)
        }
        val result = JSObject()
        result.put("alarms", arr)
        result.put("exactAllowed", canScheduleExact())
        call.resolve(result)
    }

    private fun canScheduleExact(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
        return alarmManager(context).canScheduleExactAlarms()
    }

    companion object {
        fun alarmManager(context: Context): AlarmManager =
            context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        fun pendingIntent(context: Context, id: String, title: String, body: String, requestCode: Int): PendingIntent {
            val intent = Intent(context, LaughAlarmReceiver::class.java).apply {
                action = "com.laughloom.app.ALARM"
                putExtra("id", id)
                putExtra("title", title)
                putExtra("body", body)
            }
            return PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }
    }
}

/** Persisted alarm list — survives reboot and app death. */
object AlarmStore {
    private const val PREFS = "laughloom_alarms"
    private const val KEY = "entries"

    data class Entry(val id: String, val atMillis: Long, val title: String, val body: String)

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun all(context: Context): List<Entry> {
        val raw = prefs(context).getString(KEY, "[]") ?: "[]"
        val out = mutableListOf<Entry>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                out.add(Entry(o.getString("id"), o.getLong("atMillis"), o.getString("title"), o.getString("body")))
            }
        } catch (_: Exception) {
        }
        return out
    }

    fun find(context: Context, id: String): Entry? = all(context).firstOrNull { it.id == id }

    fun upsert(context: Context, entry: Entry) {
        val list = all(context).filter { it.id != entry.id } + entry
        save(context, list)
    }

    fun remove(context: Context, id: String) {
        save(context, all(context).filter { it.id != id })
    }

    private fun save(context: Context, list: List<Entry>) {
        val arr = JSONArray()
        for (e in list) {
            arr.put(
                JSONObject().apply {
                    put("id", e.id)
                    put("atMillis", e.atMillis)
                    put("title", e.title)
                    put("body", e.body)
                }
            )
        }
        prefs(context).edit().putString(KEY, arr.toString()).apply()
    }
}

/** Fires the notification for one alarm, then acknowledges it. */
class LaughAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra("id") ?: return
        val title = intent.getStringExtra("title") ?: "LAUGH LOFT"
        val body = intent.getStringExtra("body") ?: "You are on soon."
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            manager.createNotificationChannel(
                NotificationChannel("laughloom-alerts", "Show reminders", NotificationManager.IMPORTANCE_HIGH)
            )
        }
        val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
        val contentIntent = PendingIntent.getActivity(
            context,
            id.hashCode(),
            open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val notification = NotificationCompat.Builder(context, "laughloom-alerts")
            .setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(contentIntent)
            .setAutoCancel(true)
            .build()
        manager.notify(id.hashCode(), notification)
        AlarmStore.remove(context, id)
    }
}

/** BOOT_COMPLETED — reschedule every future persisted alarm. */
class LaughBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val now = System.currentTimeMillis()
        for (entry in AlarmStore.all(context)) {
            if (entry.atMillis <= now) {
                AlarmStore.remove(context, entry.id)
                continue
            }
            LaughAlarmPlugin.alarmManager(context).setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                entry.atMillis,
                LaughAlarmPlugin.pendingIntent(context, entry.id, entry.title, entry.body, entry.id.hashCode())
            )
        }
    }
}
