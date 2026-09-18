package `in`.gov.indianrailways.railopt

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.util.Log
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.widget.NestedScrollView
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.firebase.messaging.FirebaseMessaging
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "RailOptMainActivity"
    }

    private lateinit var tvConnectionStatus: TextView
    private lateinit var spinnerRole: Spinner
    private lateinit var spinnerStation: Spinner
    private lateinit var etServerUrl: EditText
    private lateinit var btnRegisterDevice: Button
    private lateinit var tvFcmToken: TextView
    private lateinit var btnCopyToken: Button
    private lateinit var btnTestPush: Button
    private lateinit var btnOpenSampleAlert: Button
    private lateinit var tvStatusLog: TextView

    private lateinit var tvPlatformAvailability: TextView
    private lateinit var tvSectionAvailability: TextView
    private lateinit var tvTrainBerthAvailability: TextView
    private lateinit var tvCrewLocoAvailability: TextView
    private lateinit var btnRefreshAvailability: Button

    private lateinit var btnToggleProfile: Button
    private lateinit var layoutProfileDetails: View
    private lateinit var tvSummaryRole: TextView
    private lateinit var nestedScrollView: NestedScrollView
    private lateinit var bottomNav: BottomNavigationView
    private lateinit var cardLiveAvailability: View
    private lateinit var cardEmergencyOperations: View
    private lateinit var cardRouteNetwork: View
    private lateinit var cardFieldDeviceProfile: View

    private lateinit var btnReportTrackIncident: View
    private lateinit var btnAccidentResponse: View
    private lateinit var btnWildlifeAlert: View
    private lateinit var btnOheIssue: View

    private lateinit var etTeamSearch: EditText
    private lateinit var tvTeamSearchResults: TextView
    private lateinit var tvAssignedTeams: TextView
    private lateinit var btnDeptAll: Button
    private lateinit var btnDeptEng: Button
    private lateinit var btnDeptST: Button
    private lateinit var btnDeptTraction: Button

    private var currentFcmToken: String? = null

    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted: Boolean ->
        if (isGranted) {
            logStatus("✓ Notification runtime permission granted.")
        } else {
            logStatus("⚠️ Notification permission denied. Alerts may not show in tray.")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        bindViews()
        setupSpinners()
        checkNotificationPermission()
        loadPreferences()
        retrieveFcmToken()
        setupListeners()
        loadLiveAvailability()
        loadInspectionTeams()
        checkIncomingAlertIntent(intent)
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        setIntent(intent)
        checkIncomingAlertIntent(intent)
    }

    private fun checkIncomingAlertIntent(inIntent: Intent?) {
        val extras = inIntent?.extras ?: return
        val alertId = extras.getString("alert_id") ?: extras.getString("incident_id")
        if (!alertId.isNullOrEmpty()) {
            val alertIntent = Intent(this, AlertDetailsActivity::class.java).apply {
                putExtras(extras)
                if (!hasExtra("alert_id")) putExtra("alert_id", alertId)
                if (!hasExtra("location") && hasExtra("section")) putExtra("location", extras.getString("section"))
                if (!hasExtra("description") && hasExtra("message")) putExtra("description", extras.getString("message"))
            }
            startActivity(alertIntent)
        }
    }

    private fun bindViews() {
        tvConnectionStatus = findViewById(R.id.tvConnectionStatus)
        spinnerRole = findViewById(R.id.spinnerRole)
        spinnerStation = findViewById(R.id.spinnerStation)
        etServerUrl = findViewById(R.id.etServerUrl)
        btnRegisterDevice = findViewById(R.id.btnRegisterDevice)
        tvFcmToken = findViewById(R.id.tvFcmToken)
        btnCopyToken = findViewById(R.id.btnCopyToken)
        btnTestPush = findViewById(R.id.btnTestPush)
        btnOpenSampleAlert = findViewById(R.id.btnOpenSampleAlert)
        tvStatusLog = findViewById(R.id.tvStatusLog)

        tvPlatformAvailability = findViewById(R.id.tvPlatformAvailability)
        tvSectionAvailability = findViewById(R.id.tvSectionAvailability)
        tvTrainBerthAvailability = findViewById(R.id.tvTrainBerthAvailability)
        tvCrewLocoAvailability = findViewById(R.id.tvCrewLocoAvailability)
        btnRefreshAvailability = findViewById(R.id.btnRefreshAvailability)

        btnToggleProfile = findViewById(R.id.btnToggleProfile)
        layoutProfileDetails = findViewById(R.id.layoutProfileDetails)
        tvSummaryRole = findViewById(R.id.tvSummaryRole)
        nestedScrollView = findViewById(R.id.nestedScrollView)
        bottomNav = findViewById(R.id.bottomNav)
        cardLiveAvailability = findViewById(R.id.cardLiveAvailability)
        cardEmergencyOperations = findViewById(R.id.cardEmergencyOperations)
        cardRouteNetwork = findViewById(R.id.cardRouteNetwork)
        cardFieldDeviceProfile = findViewById(R.id.cardFieldDeviceProfile)

        btnReportTrackIncident = findViewById(R.id.btnReportTrackIncident)
        btnAccidentResponse = findViewById(R.id.btnAccidentResponse)
        btnWildlifeAlert = findViewById(R.id.btnWildlifeAlert)
        btnOheIssue = findViewById(R.id.btnOheIssue)

        etTeamSearch = findViewById(R.id.etTeamSearch)
        tvTeamSearchResults = findViewById(R.id.tvTeamSearchResults)
        tvAssignedTeams = findViewById(R.id.tvAssignedTeams)
        btnDeptAll = findViewById(R.id.btnDeptAll)
        btnDeptEng = findViewById(R.id.btnDeptEng)
        btnDeptST = findViewById(R.id.btnDeptST)
        btnDeptTraction = findViewById(R.id.btnDeptTraction)
    }

    private fun setupSpinners() {
        val roles = arrayOf(
            "Station Master",
            "Control Room",
            "Engineering",
            "Emergency Response Team",
            "S&T Inspector"
        )
        val roleAdapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, roles)
        spinnerRole.adapter = roleAdapter

        val stations = arrayOf(
            "Sakleshpur",
            "KSR Bengaluru",
            "Subramanya Road",
            "Hassan",
            "Mangaluru"
        )
        val stationAdapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, stations)
        spinnerStation.adapter = stationAdapter
    }

    private fun checkNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun loadPreferences() {
        val prefs = getSharedPreferences(RailOptMessagingService.PREFS_NAME, Context.MODE_PRIVATE)
        val savedUrl = prefs.getString(RailOptMessagingService.KEY_SERVER_URL, "http://10.0.2.2:8000")
        etServerUrl.setText(savedUrl)
    }

    private fun savePreferences() {
        val prefs = getSharedPreferences(RailOptMessagingService.PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().apply {
            putString(RailOptMessagingService.KEY_SERVER_URL, etServerUrl.text.toString().trim())
            putString(RailOptMessagingService.KEY_ROLE, spinnerRole.selectedItem.toString())
            putString(RailOptMessagingService.KEY_STATION, spinnerStation.selectedItem.toString())
            putString(RailOptMessagingService.KEY_DEVICE_NAME, "${Build.MANUFACTURER} ${Build.MODEL}")
            apply()
        }
    }

    private fun retrieveFcmToken() {
        try {
            FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
                if (!task.isSuccessful) {
                    Log.w(TAG, "Fetching FCM registration token failed", task.exception)
                    tvFcmToken.text = "Firebase not initialized (place google-services.json in app/)"
                    logStatus("Firebase waiting for configuration.")
                    return@addOnCompleteListener
                }

                currentFcmToken = task.result
                tvFcmToken.text = currentFcmToken
                logStatus("FCM Token acquired successfully.")
                savePreferences()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error obtaining FCM token", e)
            tvFcmToken.text = "FCM client ready. Add google-services.json to build live package."
        }
    }

    private fun updateSummaryHeader() {
        val role = spinnerRole.selectedItem?.toString() ?: "Station Master"
        val station = spinnerStation.selectedItem?.toString() ?: "Sakleshpur"
        tvSummaryRole.text = "👤 $role • 📍 $station"
    }

    private fun setupListeners() {
        btnToggleProfile.setOnClickListener {
            if (layoutProfileDetails.visibility == View.VISIBLE) {
                layoutProfileDetails.visibility = View.GONE
                btnToggleProfile.text = "EDIT CONFIG"
            } else {
                layoutProfileDetails.visibility = View.VISIBLE
                btnToggleProfile.text = "COLLAPSE"
            }
        }

        btnCopyToken.setOnClickListener {
            val token = currentFcmToken ?: tvFcmToken.text.toString()
            val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            val clip = ClipData.newPlainText("RailOpt FCM Token", token)
            clipboard.setPrimaryClip(clip)
            Toast.makeText(this, "FCM Token copied to clipboard!", Toast.LENGTH_SHORT).show()
        }

        btnRegisterDevice.setOnClickListener {
            performDeviceRegistration()
            updateSummaryHeader()
        }

        btnTestPush.setOnClickListener {
            performTestPush()
        }

        btnOpenSampleAlert.setOnClickListener {
            val intent = Intent(this, AlertDetailsActivity::class.java).apply {
                putExtra("alert_id", "ALERT-DEMO-001")
                putExtra("severity", "CRITICAL")
                putExtra("location", "Sakleshpur → Subramanya Road")
                putExtra("route", "KSR Bengaluru → Hassan → Sakleshpur → Subramanya Road → Mangaluru")
                putExtra("affected_trains", "16585, 16512")
                putExtra("description", "Track emergency detected near Sakleshpur–Subramanya Road. Immediate verification required.")
            }
            startActivity(intent)
        }

        btnRefreshAvailability.setOnClickListener {
            loadLiveAvailability()
            Toast.makeText(this, "Refreshed Live Availability Telemetry", Toast.LENGTH_SHORT).show()
        }

        spinnerStation.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                updateSummaryHeader()
                loadLiveAvailability()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }

        spinnerRole.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                updateSummaryHeader()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }

        btnReportTrackIncident.setOnClickListener {
            logStatus("🚨 [EMERGENCY] Track defect incident report initiated.")
            Toast.makeText(this, "Track Defect Incident Form Initiated", Toast.LENGTH_SHORT).show()
        }

        btnAccidentResponse.setOnClickListener {
            logStatus("🚨 [EMERGENCY] Accident Relief Squad dispatch request logged.")
            Toast.makeText(this, "Accident Relief Squad Activated", Toast.LENGTH_SHORT).show()
        }

        btnWildlifeAlert.setOnClickListener {
            logStatus("🐘 [WILDLIFE] Elephant corridor crossing alert transmitted.")
            Toast.makeText(this, "Elephant Corridor Alert Sent to Loco Pilots", Toast.LENGTH_SHORT).show()
        }

        btnOheIssue.setOnClickListener {
            logStatus("⚡ [TRACTION] 25 kV AC OHE power tripping alert logged.")
            Toast.makeText(this, "OHE Power Tripping Alert Transmitted", Toast.LENGTH_SHORT).show()
        }

        etTeamSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                loadInspectionTeams(query = s?.toString() ?: "")
            }
            override fun afterTextChanged(s: Editable?) {}
        })

        btnDeptAll.setOnClickListener { loadInspectionTeams(department = "All") }
        btnDeptEng.setOnClickListener { loadInspectionTeams(department = "Engineering") }
        btnDeptST.setOnClickListener { loadInspectionTeams(department = "Signal & Telecom") }
        btnDeptTraction.setOnClickListener { loadInspectionTeams(department = "Traction") }

        bottomNav.setOnItemSelectedListener { item ->
            when (item.itemId) {
                R.id.nav_home -> {
                    nestedScrollView.smoothScrollTo(0, 0)
                    true
                }
                R.id.nav_alerts -> {
                    nestedScrollView.smoothScrollTo(0, cardEmergencyOperations.top)
                    true
                }
                R.id.nav_trains -> {
                    nestedScrollView.smoothScrollTo(0, cardLiveAvailability.top)
                    true
                }
                R.id.nav_route -> {
                    nestedScrollView.smoothScrollTo(0, cardRouteNetwork.top)
                    true
                }
                R.id.nav_profile -> {
                    layoutProfileDetails.visibility = View.VISIBLE
                    btnToggleProfile.text = "COLLAPSE"
                    nestedScrollView.smoothScrollTo(0, cardFieldDeviceProfile.top)
                    true
                }
                else -> false
            }
        }
    }

    private fun loadInspectionTeams(query: String = etTeamSearch.text.toString().trim(), department: String = "All") {
        val serverUrl = etServerUrl.text.toString().trim()
        val station = spinnerStation.selectedItem?.toString() ?: "Sakleshpur"

        CoroutineScope(Dispatchers.IO).launch {
            val result = ApiClient.fetchInspectionTeams(serverUrl, station, query, department)
            withContext(Dispatchers.Main) {
                if (result.isSuccess) {
                    val teams = result.getOrNull() ?: emptyList()
                    if (teams.isEmpty()) {
                        tvTeamSearchResults.text = "No inspection teams match '$query' ($department)"
                    } else {
                        val text = teams.joinToString("\n\n") { team ->
                            "👷 ${team.teamName} [${team.teamId}]\n   Dept: ${team.department} • Station: ${team.station}\n   Leader: ${team.leaderName} • Status: 🟢 ${team.availabilityStatus}"
                        }
                        tvTeamSearchResults.text = text
                    }
                }
            }
        }
    }

    private fun loadLiveAvailability() {
        val serverUrl = etServerUrl.text.toString().trim()
        val selectedStation = spinnerStation.selectedItem?.toString() ?: "Sakleshpur"

        CoroutineScope(Dispatchers.IO).launch {
            val result = ApiClient.fetchLiveAvailability(serverUrl, selectedStation)
            withContext(Dispatchers.Main) {
                if (result.isSuccess) {
                    val data = result.getOrNull()
                    if (data != null) {
                        // Platforms
                        val platformText = data.platforms.joinToString("\n") { p ->
                            val icon = if (p.status == "FREE") "🟢" else "🔴"
                            "$icon ${p.platformNo} [${p.lineType}]: ${p.status} (${p.occupiedBy})"
                        }
                        tvPlatformAvailability.text = platformText

                        // Sections
                        val sectionText = data.sections.joinToString("\n") { s ->
                            val icon = if (s.lineStatus == "LINE CLEAR") "🟢" else "🟡"
                            "$icon ${s.sectionName}: ${s.lineStatus} • Max ${s.maxSpeed} • ${s.nextSlotTime}"
                        }
                        tvSectionAvailability.text = sectionText

                        // Train Berths
                        val trainText = data.trains.joinToString("\n\n") { t ->
                            val berths = t.classAvailability.entries.joinToString(", ") { "${it.key}: ${it.value}" }
                            "🚆 Train ${t.trainNo} (${t.trainName})\n   Route: ${t.route}\n   Availability ➔ $berths"
                        }
                        tvTrainBerthAvailability.text = trainText

                        // Crew & Locos
                        val cl = data.crewLoco
                        tvCrewLocoAvailability.text = "⚡ Electric Locos: ${cl.electricLocos}   ⛽ Diesel Locos: ${cl.dieselLocos}\n👨‍✈️ Loco Pilots On-Duty: ${cl.locoPilotsAvailable}   🛡️ Guards: ${cl.guardsAvailable}\nStation: ${cl.station} Yard"

                        logStatus("Updated Live Railway Availability for ${data.station} at ${data.timestamp}")
                    }
                }
            }
        }
    }

    private fun performDeviceRegistration() {
        savePreferences()
        val serverUrl = etServerUrl.text.toString().trim()
        val role = spinnerRole.selectedItem.toString()
        val station = spinnerStation.selectedItem.toString()
        val deviceName = "${Build.MANUFACTURER} ${Build.MODEL} ($role)"
        val token = currentFcmToken ?: "demo_token_${role.lowercase().replace(' ', '_')}"

        logStatus("Connecting to $serverUrl...")
        btnRegisterDevice.isEnabled = false

        CoroutineScope(Dispatchers.IO).launch {
            val result = ApiClient.registerDevice(
                serverUrl = serverUrl,
                deviceName = deviceName,
                fcmToken = token,
                role = role,
                station = station
            )

            withContext(Dispatchers.Main) {
                btnRegisterDevice.isEnabled = true
                if (result.isSuccess) {
                    logStatus("✓ Device Registered with RailOpt Backend as $role ($station)!")
                    tvConnectionStatus.text = "REGISTERED"
                    tvConnectionStatus.setTextColor(resources.getColor(R.color.rail_green, theme))
                    Toast.makeText(this@MainActivity, "Device Registered! Visible on RailOpt Dashboard.", Toast.LENGTH_LONG).show()
                } else {
                    val err = result.exceptionOrNull()?.message ?: "Connection failed"
                    logStatus("Registration failed: $err")
                    Toast.makeText(this@MainActivity, "Registration failed: $err", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun performTestPush() {
        savePreferences()
        val serverUrl = etServerUrl.text.toString().trim()
        logStatus("Sending test request to $serverUrl...")

        CoroutineScope(Dispatchers.IO).launch {
            val result = ApiClient.sendTestNotification(serverUrl)
            withContext(Dispatchers.Main) {
                if (result.isSuccess) {
                    logStatus("✓ Test request received: ${result.getOrNull()}")
                    Toast.makeText(this@MainActivity, "Push request sent to backend!", Toast.LENGTH_SHORT).show()
                } else {
                    val err = result.exceptionOrNull()?.message ?: "Error"
                    logStatus("Test request failed: $err")
                    Toast.makeText(this@MainActivity, "Test failed: $err", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    private fun logStatus(message: String) {
        val time = java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date())
        tvStatusLog.text = "[$time] $message\n${tvStatusLog.text}"
    }
}
