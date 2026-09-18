package `in`.gov.indianrailways.railopt

data class PlatformAvailability(
    val platformNo: String,
    val status: String, // "FREE", "OCCUPIED", "MAINTENANCE"
    val occupiedBy: String = "-",
    val lineType: String = "Main Line"
)

data class SectionLineAvailability(
    val sectionName: String,
    val lineStatus: String, // "LINE CLEAR", "CAUTION 30 KM/H", "BLOCKED"
    val maxSpeed: String,
    val nextSlotTime: String
)

data class TrainBerthAvailability(
    val trainNo: String,
    val trainName: String,
    val route: String,
    val classAvailability: Map<String, Int> // e.g., "1A" to 4, "2A" to 18, "3A" to 45, "SL" to 110
)

data class CrewLocoAvailability(
    val station: String,
    val dieselLocos: Int,
    val electricLocos: Int,
    val locoPilotsAvailable: Int,
    val guardsAvailable: Int
)

data class LiveAvailabilityData(
    val station: String,
    val timestamp: String,
    val platforms: List<PlatformAvailability>,
    val sections: List<SectionLineAvailability>,
    val trains: List<TrainBerthAvailability>,
    val crewLoco: CrewLocoAvailability
)
