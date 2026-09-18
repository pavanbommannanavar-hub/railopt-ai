package `in`.gov.indianrailways.railopt

data class InspectionTeam(
    val teamId: String,
    val teamName: String,
    val department: String, // "Engineering", "Traction", "Signal & Telecom", "Electrical", "Track Maintenance"
    val station: String,
    val availabilityStatus: String, // "Available", "On Duty", "Assigned"
    val leaderName: String,
    var isSelected: Boolean = false
)

enum class AlertLifecycleStage {
    CREATED,
    READ,
    ARRIVED,
    INSPECTING,
    CORRECTED,
    VERIFIED_CLOSED
}

data class AlertLifecycleEvent(
    val stage: AlertLifecycleStage,
    val stageName: String,
    val timestamp: String,
    val actor: String, // e.g., "Inspection Team 04", "Control Room"
    val remarks: String = ""
)
