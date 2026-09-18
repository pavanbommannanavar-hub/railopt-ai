package `in`.gov.indianrailways.railopt

import android.content.Context
import android.os.Build
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class AlertDetailsActivity : AppCompatActivity() {

    private lateinit var tvAlertId: TextView
    private lateinit var tvLocation: TextView
    private lateinit var tvRoute: TextView
    private lateinit var tvTimestamp: TextView
    private lateinit var tvAffectedTrains: TextView
    private lateinit var tvDescription: TextView
    private lateinit var tvRequiredAction: TextView
    private lateinit var tvSeverityBadge: TextView
    private lateinit var tvAckStatus: TextView
    private lateinit var btnAcknowledgeAlert: Button
    private lateinit var btnClose: Button

    private lateinit var btnReadAlert: Button
    private lateinit var btnArrivedAlert: Button
    private lateinit var btnStartInspection: Button
    private lateinit var btnIssueCorrected: Button
    private lateinit var btnVerifyClose: Button
    private lateinit var etCorrectionRemarks: EditText
    private lateinit var tvAlertTimeline: TextView

    private var alertId: String = "ALERT-001"
    private var isAcknowledged: Boolean = false
    private var currentStage: AlertLifecycleStage = AlertLifecycleStage.CREATED

    private val timelineEvents = mutableListOf<AlertLifecycleEvent>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_alert_details)

        bindViews()
        populateData()
        setupListeners()
        initTimeline()
    }

    private fun bindViews() {
        tvAlertId = findViewById(R.id.tvAlertId)
        tvLocation = findViewById(R.id.tvLocation)
        tvRoute = findViewById(R.id.tvRoute)
        tvTimestamp = findViewById(R.id.tvTimestamp)
        tvAffectedTrains = findViewById(R.id.tvAffectedTrains)
        tvDescription = findViewById(R.id.tvDescription)
        tvRequiredAction = findViewById(R.id.tvRequiredAction)
        tvSeverityBadge = findViewById(R.id.tvSeverityBadge)
        tvAckStatus = findViewById(R.id.tvAckStatus)
        btnAcknowledgeAlert = findViewById(R.id.btnAcknowledgeAlert)
        btnClose = findViewById(R.id.btnClose)

        btnReadAlert = findViewById(R.id.btnReadAlert)
        btnArrivedAlert = findViewById(R.id.btnArrivedAlert)
        btnStartInspection = findViewById(R.id.btnStartInspection)
        btnIssueCorrected = findViewById(R.id.btnIssueCorrected)
        btnVerifyClose = findViewById(R.id.btnVerifyClose)
        etCorrectionRemarks = findViewById(R.id.etCorrectionRemarks)
        tvAlertTimeline = findViewById(R.id.tvAlertTimeline)
    }

    private fun initTimeline() {
        val now = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
        timelineEvents.add(AlertLifecycleEvent(AlertLifecycleStage.CREATED, "Alert Created", now, "Control Room"))
        renderTimeline()
    }

    private fun renderTimeline() {
        val stagesOrder = listOf(
            AlertLifecycleStage.CREATED to "Alert Created by Control Room",
            AlertLifecycleStage.READ to "Read by Inspection Team 04",
            AlertLifecycleStage.ARRIVED to "Arrived at Location",
            AlertLifecycleStage.INSPECTING to "Inspection in Progress",
            AlertLifecycleStage.CORRECTED to "Issue Corrected — Awaiting Verification",
            AlertLifecycleStage.VERIFIED_CLOSED to "Verified & Incident Closed"
        )

        val timelineText = stagesOrder.joinToString("\n│\n") { (stage, name) ->
            val event = timelineEvents.find { it.stage == stage }
            if (event != null) {
                "● $name\n   └─ [${event.timestamp}] ${event.actor} ${if (event.remarks.isNotEmpty()) "• " + event.remarks else ""}"
            } else {
                "○ $name (Pending)"
            }
        }

        tvAlertTimeline.text = timelineText
    }

    private fun advanceStage(stage: AlertLifecycleStage, actor: String, remarks: String = "") {
        currentStage = stage
        val now = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
        val prefs = getSharedPreferences(RailOptMessagingService.PREFS_NAME, MODE_PRIVATE)
        val serverUrl = prefs.getString(RailOptMessagingService.KEY_SERVER_URL, "http://10.0.2.2:8000") ?: "http://10.0.2.2:8000"

        CoroutineScope(Dispatchers.IO).launch {
            ApiClient.updateAlertLifecycleStatus(serverUrl, alertId, stage, actor, remarks)
            withContext(Dispatchers.Main) {
                timelineEvents.removeAll { it.stage == stage }
                timelineEvents.add(AlertLifecycleEvent(stage, stage.name, now, actor, remarks))
                renderTimeline()

                val stageToast = when (stage) {
                    AlertLifecycleStage.READ -> "✓ Marked as READ by $actor"
                    AlertLifecycleStage.ARRIVED -> "📍 Marked as ARRIVED at site"
                    AlertLifecycleStage.INSPECTING -> "🔎 Marked as INSPECTION IN PROGRESS"
                    AlertLifecycleStage.CORRECTED -> "✓ Marked as CORRECTED — Awaiting Verification"
                    AlertLifecycleStage.VERIFIED_CLOSED -> "🟢 Alert VERIFIED & INCIDENT CLOSED"
                    else -> "Status Updated"
                }

                tvAckStatus.text = "LIFECYCLE STATUS: ${stage.name} (Updated $now)"
                Toast.makeText(this@AlertDetailsActivity, stageToast, Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun populateData() {
        alertId = intent.getStringExtra("alert_id") ?: "ALERT-DEMO-001"
        val location = intent.getStringExtra("location") ?: "Sakleshpur → Subramanya Road"
        val route = intent.getStringExtra("route")
            ?: "KSR Bengaluru → Hassan → Sakleshpur → Subramanya Road → Mangaluru"
        val severity = intent.getStringExtra("severity") ?: "CRITICAL"
        val timestamp = intent.getStringExtra("timestamp")
            ?: SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
        val affectedTrains = intent.getStringExtra("affected_trains") ?: "16585, 16512"
        val description = intent.getStringExtra("description")
            ?: "Track emergency detected near Sakleshpur–Subramanya Road. Immediate verification required."

        tvAlertId.text = alertId
        tvLocation.text = location
        tvRoute.text = route
        tvSeverityBadge.text = severity
        tvTimestamp.text = timestamp
        tvAffectedTrains.text = affectedTrains
        tvDescription.text = description
        tvRequiredAction.text = "IMMEDIATE STOP AND INSPECT • VERIFY BLOCK WITH CONTROL ROOM"
    }

    private fun setupListeners() {
        btnClose.setOnClickListener {
            finish()
        }

        btnAcknowledgeAlert.setOnClickListener {
            if (isAcknowledged) return@setOnClickListener
            performAcknowledgement()
        }

        btnReadAlert.setOnClickListener {
            advanceStage(AlertLifecycleStage.READ, "Track Inspection Team 04")
        }

        btnArrivedAlert.setOnClickListener {
            advanceStage(AlertLifecycleStage.ARRIVED, "Track Inspection Team 04")
        }

        btnStartInspection.setOnClickListener {
            advanceStage(AlertLifecycleStage.INSPECTING, "Track Inspection Team 04")
        }

        btnIssueCorrected.setOnClickListener {
            val remarks = etCorrectionRemarks.text.toString().trim().ifEmpty { "Track defect repaired & verified." }
            advanceStage(AlertLifecycleStage.CORRECTED, "Track Inspection Team 04", remarks)
        }

        btnVerifyClose.setOnClickListener {
            advanceStage(AlertLifecycleStage.VERIFIED_CLOSED, "Control Room Officer", "Verified Clear")
        }
    }

    private fun performAcknowledgement() {
        btnAcknowledgeAlert.isEnabled = false
        btnAcknowledgeAlert.text = "TRANSMITTING ACKNOWLEDGEMENT..."

        val prefs = getSharedPreferences(RailOptMessagingService.PREFS_NAME, Context.MODE_PRIVATE)
        val serverUrl = prefs.getString(RailOptMessagingService.KEY_SERVER_URL, "http://10.0.2.2:8000") ?: "http://10.0.2.2:8000"
        val role = prefs.getString(RailOptMessagingService.KEY_ROLE, "Station Master") ?: "Station Master"
        val deviceId = "${Build.MANUFACTURER}-${Build.MODEL}"
        val userId = "USR-${role.uppercase().replace(' ', '-')}"

        CoroutineScope(Dispatchers.IO).launch {
            val result = ApiClient.acknowledgeAlert(
                serverUrl = serverUrl,
                alertId = alertId,
                userId = userId,
                deviceId = deviceId,
                role = role
            )

            withContext(Dispatchers.Main) {
                if (result.isSuccess) {
                    isAcknowledged = true
                    val nowTime = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
                    tvAckStatus.text = "✓ ACKNOWLEDGED BY $role AT $nowTime"
                    tvAckStatus.setTextColor(resources.getColor(R.color.rail_green, theme))
                    btnAcknowledgeAlert.text = "✓ ALERT ACKNOWLEDGED"
                    btnAcknowledgeAlert.setBackgroundColor(resources.getColor(R.color.rail_surface, theme))
                    btnAcknowledgeAlert.setTextColor(resources.getColor(R.color.text_secondary, theme))

                    Toast.makeText(
                        this@AlertDetailsActivity,
                        "Emergency Alert ACKNOWLEDGED! Live RailOpt Dashboard updated.",
                        Toast.LENGTH_LONG
                    ).show()
                } else {
                    btnAcknowledgeAlert.isEnabled = true
                    btnAcknowledgeAlert.text = "RETRY ACKNOWLEDGE"
                    val err = result.exceptionOrNull()?.message ?: "Network error"
                    Toast.makeText(this@AlertDetailsActivity, "Acknowledge error: $err", Toast.LENGTH_LONG).show()
                }
            }
        }
    }
}
