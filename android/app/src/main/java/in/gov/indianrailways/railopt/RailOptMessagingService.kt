package `in`.gov.indianrailways.railopt

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class RailOptMessagingService : FirebaseMessagingService() {

    companion object {
        private const val TAG = "RailOptFCM"
        const val CHANNEL_ID = "railopt_critical_alerts"
        const val PREFS_NAME = "railopt_fcm_prefs"
        const val KEY_FCM_TOKEN = "fcm_token"
        const val KEY_SERVER_URL = "server_url"
        const val KEY_ROLE = "user_role"
        const val KEY_STATION = "station"
        const val KEY_DEVICE_NAME = "device_name"
    }

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        Log.i(TAG, "New FCM Token received: $token")

        // Save locally in SharedPreferences
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_FCM_TOKEN, token).apply()

        // Attempt automatic background registration with RailOpt backend
        val serverUrl = prefs.getString(KEY_SERVER_URL, "http://10.0.2.2:8000") ?: "http://10.0.2.2:8000"
        val role = prefs.getString(KEY_ROLE, "Station Master") ?: "Station Master"
        val station = prefs.getString(KEY_STATION, "Sakleshpur") ?: "Sakleshpur"
        val deviceName = prefs.getString(KEY_DEVICE_NAME, "${Build.MANUFACTURER} ${Build.MODEL}") ?: "Android Device"

        CoroutineScope(Dispatchers.IO).launch {
            ApiClient.registerDevice(
                serverUrl = serverUrl,
                deviceName = deviceName,
                fcmToken = token,
                role = role,
                station = station
            )
        }
    }

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        Log.i(TAG, "FCM Message received from: ${remoteMessage.from}")

        // 1. Extract notification title and body
        val title = remoteMessage.notification?.title
            ?: remoteMessage.data["title"]
            ?: "🚨 RAILOPT AI — CRITICAL ALERT"

        val body = remoteMessage.notification?.body
            ?: remoteMessage.data["body"]
            ?: remoteMessage.data["message"]
            ?: "Track emergency detected near Sakleshpur–Subramanya Road. Immediate verification required."

        // 2. Extract rich payload data (Section 13 & 15)
        val alertId = remoteMessage.data["alert_id"] ?: remoteMessage.data["incident_id"] ?: "ALERT-${System.currentTimeMillis() % 100000}"
        val alertType = remoteMessage.data["alert_type"] ?: remoteMessage.data["incident_type"] ?: "TRACK_EMERGENCY"
        val severity = remoteMessage.data["severity"] ?: "CRITICAL"
        val location = remoteMessage.data["location"] ?: remoteMessage.data["section"] ?: "Sakleshpur → Subramanya Road"
        val station = remoteMessage.data["station"] ?: "Sakleshpur"
        val route = remoteMessage.data["route"] ?: "KSR Bengaluru → Hassan → Sakleshpur → Subramanya Road → Mangaluru"
        val affectedTrains = remoteMessage.data["affected_trains"] ?: remoteMessage.data["approaching_train"] ?: "16585, 16512"
        val timestamp = remoteMessage.data["timestamp"] ?: java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date())
        val description = remoteMessage.data["description"] ?: body

        // 3. Build Intent to open Emergency Alert Details screen (Section 15)
        val intent = Intent(this, AlertDetailsActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            // Preserve all incoming telemetry data keys
            remoteMessage.data.forEach { (k, v) -> putExtra(k, v) }
            putExtra("alert_id", alertId)
            putExtra("alert_type", alertType)
            putExtra("severity", severity)
            putExtra("location", location)
            putExtra("station", station)
            putExtra("route", route)
            putExtra("affected_trains", affectedTrains)
            putExtra("timestamp", timestamp)
            putExtra("description", description)
            putExtra("title", title)
        }

        val pendingIntent = PendingIntent.getActivity(
            this,
            alertId.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // 4. Create Notification Channel for Android O+
        createNotificationChannel()

        // 5. Build high-priority heads-up notification with sound & vibration
        val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        val notificationBuilder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_alert)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setColor(0xDC2626) // Signal Red
            .setAutoCancel(true)
            .setSound(soundUri)
            .setVibrate(longArrayOf(0, 500, 200, 500, 200, 500))
            .setContentIntent(pendingIntent)
            .addAction(
                android.R.drawable.ic_menu_view,
                "ACKNOWLEDGE ALERT",
                pendingIntent
            )

        val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        notificationManager.notify(alertId.hashCode(), notificationBuilder.build())
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val name = getString(R.string.notification_channel_name)
            val descriptionText = getString(R.string.notification_channel_desc)
            val importance = NotificationManager.IMPORTANCE_HIGH
            val channel = NotificationChannel(CHANNEL_ID, name, importance).apply {
                description = descriptionText
                enableLights(true)
                lightColor = 0xDC2626
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 500, 200, 500, 200, 500)
                val audioAttributes = AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .build()
                setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), audioAttributes)
            }
            val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            notificationManager.createNotificationChannel(channel)
        }
    }
}
