export interface StationDefect {
  defectId: string
  defectType: string
  assetAffected: string
  location: string
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  status: 'OPEN' | 'UNDER REVIEW' | 'SCHEDULED' | 'IN PROGRESS' | 'RESOLVED'
  reportedTime: string
  dueDate: string
  responsibleDepartment: 'Engineering' | 'Traction Distribution' | 'Signal & Telecom'
  operationalImpact: string
}

export interface StationAssetHealthItem {
  name: string
  category: 'Track' | 'OHE' | 'Signals' | 'Points & Crossings' | 'Telecom' | 'Structures'
  status: 'GREEN' | 'YELLOW' | 'RED' | 'BLUE'
  healthScore: number
  summary: string
}

export interface StationData {
  stationCode: string
  name: string
  fullName: string
  division: string
  railwayZone: string
  operationalStatus: 'OPERATIONAL' | 'CAUTION' | 'BLOCK IN PROGRESS'
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  assetHealthPct: number
  openTasks: number
  activeBlocks: number
  elevationMeters: number
  kmFromSbc: number
  tracks: number
  platforms: number
  trackStatus: string
  blockSections: string
  electrificationStatus: string
  signallingStatus: string
  telecomStatus: string
  pointsAndCrossings: string
  assetHealth: StationAssetHealthItem[]
  activeDefects: StationDefect[]
  maintenance: {
    engineeringTasks: number
    tractionTasks: number
    signalTelecomTasks: number
    openTasksCount: number
    criticalTasksCount: number
    overdueTasksCount: number
    plannedTasksCount: number
    requiredBlocksCount: number
  }
  trainImpact: {
    affectedTrains: number
    expectedDelayMin: number
    activeConflicts: number
    blockImpact: 'LOW' | 'MEDIUM' | 'HIGH'
    trainSummary: string
  }
  aiRecommendation: string
  aiDecisionExplanation: {
    asset: string
    defect: string
    maintenanceTask: string
    blockRequirement: string
    trainImpact: string
    aiOptimization: string
    assetAvailability: string
    rationale: string
  }
  dataStatus: 'SYNTHETIC DEMO DATA' | 'SIMULATED' | 'LIVE'
}

export interface WesternGhatsData {
  name: string
  title: string
  gradient: string
  stats: string
  electrification: string
  description: string
  features: string[]
  betweenStations: [string, string]
}

export interface RouteNetwork {
  name: string
  corridor: string
  totalDistanceKm: number
  rulingGradient: string
  electrification: string
  railwayZones: string[]
  westernGhats: WesternGhatsData
  stations: StationData[]
}

export const ROUTE_NETWORK: RouteNetwork = {
  name: 'KSR TO MANGLORE',
  corridor: 'Bengaluru City (SBC) — Hassan (HAS) — Sakleshpur (SKLR) — Mangaluru Central (MAQ)',
  totalDistanceKm: 356,
  rulingGradient: '1 in 50 (Sakleshpur – Subrahmanya Road Ghat)',
  electrification: '25 kV AC 50 Hz OHE',
  railwayZones: ['South Western Railway (SWR)', 'Southern Railway (SR)'],
  westernGhats: {
    name: 'WESTERN GHATS',
    title: 'Sakleshpur – Subrahmanya Road Mountain Pass',
    gradient: '1 in 50 Gradient Mountain Pass',
    stats: '57 Tunnels • 109 Bridges',
    electrification: '25 kV AC OHE',
    description: 'Critical Western Ghats mountain section with continuous 1 in 50 ruling gradient, requiring compulsory banker locomotives, catch sidings, and automated track monitoring.',
    features: [
      'Ruling 1 in 50 gradient over 55 km descent',
      '57 railway tunnels totalling 11 km',
      '109 bridges spanning deep ravines',
      'Continuous 25 kV AC overhead catenary',
      'Emergency Catch Sidings at Kadagaravalli & Yedakumari',
      'Subrahmanya Road 220/25 kV Traction Sub-Station (TSS)',
    ],
    betweenStations: ['SKLR', 'SBHR'],
  },
  stations: [
    {
      stationCode: 'SBC',
      name: 'KSR Bengaluru City Jn.',
      fullName: 'Krantivira Sangolli Rayanna Bengaluru City Junction',
      division: 'Bengaluru Division (SBC)',
      railwayZone: 'South Western Railway (SWR)',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'LOW',
      assetHealthPct: 96,
      openTasks: 5,
      activeBlocks: 2,
      elevationMeters: 920,
      kmFromSbc: 0,
      tracks: 15,
      platforms: 10,
      trackStatus: 'Normal mainline operating condition, electronic interlocking active',
      blockSections: 'SBC–KGI Automatic Block Territory with 4-aspect colour light signals',
      electrificationStatus: '25 kV AC 50 Hz Energized, Dual feeder redundancy',
      signallingStatus: 'Electronic Interlocking (EI) with CTC interface',
      telecomStatus: 'OFC backbone with secondary digital microwave link',
      pointsAndCrossings: '42 turnout units with clamp-type point machines',
      assetHealth: [
        { name: 'Track & Rails', category: 'Track', status: 'GREEN', healthScore: 95, summary: 'Continuous welded 60 kg/m rails, ultrasonic flaw detection clear' },
        { name: '25 kV Catenary', category: 'OHE', status: 'GREEN', healthScore: 98, summary: 'Contact wire height and stagger within SWR tolerance' },
        { name: 'Signalling EI', category: 'Signals', status: 'GREEN', healthScore: 96, summary: 'Route Relay Interlocking panel fully operational' },
        { name: 'Points & Motors', category: 'Points & Crossings', status: 'YELLOW', healthScore: 84, summary: 'Point 104B motor drive showing slightly elevated current draw' },
        { name: 'OFC & Telecom', category: 'Telecom', status: 'GREEN', healthScore: 99, summary: 'Optical fiber communication with 99.99% uptime' },
        { name: 'Terminal Platform Lines', category: 'Structures', status: 'GREEN', healthScore: 94, summary: 'All 10 platform lines clear with hydraulic buffer stops' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-SBC-012',
          defectType: 'Point Machine Electrical Wear',
          assetAffected: 'Point 104B Motor Assembly',
          location: 'North Yard Lead Track',
          severity: 'MEDIUM',
          status: 'UNDER REVIEW',
          reportedTime: 'Today 04:30 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Signal & Telecom',
          operationalImpact: 'Minor sluggish throw on Platform 4 departure switch',
        },
        {
          defectId: 'DEF-SBC-019',
          defectType: 'OHE Contact Wire Micro-Wear',
          assetAffected: 'Catenary Mast SBC-M12',
          location: 'West Yard Line 3',
          severity: 'LOW',
          status: 'SCHEDULED',
          reportedTime: 'Yesterday 18:20 IST',
          dueDate: 'In 3 days',
          responsibleDepartment: 'Traction Distribution',
          operationalImpact: 'No speed restriction required; routine tension check due',
        },
      ],
      maintenance: {
        engineeringTasks: 2,
        tractionTasks: 1,
        signalTelecomTasks: 2,
        openTasksCount: 5,
        criticalTasksCount: 0,
        overdueTasksCount: 1,
        plannedTasksCount: 4,
        requiredBlocksCount: 2,
      },
      trainImpact: {
        affectedTrains: 2,
        expectedDelayMin: 4,
        activeConflicts: 0,
        blockImpact: 'LOW',
        trainSummary: '16585 Bengaluru–Mangaluru Exp & 20607 Vande Bharat on scheduled corridors',
      },
      aiRecommendation: 'Co-locate Point 104B motor overhaul with planned Yard Line 3 catenary maintenance during the 01:30–03:45 low-density traffic window.',
      aiDecisionExplanation: {
        asset: 'Point 104B & Catenary Mast M12',
        defect: 'Sluggish switch throw and contact wire tension calibration',
        maintenanceTask: 'S&T point overhaul + TRD contact wire tensioning',
        blockRequirement: 'Combined 135-minute maintenance block across West Yard Lead',
        trainImpact: 'Zero passenger train conflicts; re-routes empty rake shunting to Line 6',
        aiOptimization: 'OR-Tools CP-SAT merged S&T and TRD possessions into a single unified block',
        assetAvailability: '98.4% projected post-possession availability',
        rationale: 'Combining S&T and TRD tasks reduces yard possession time by 45 minutes and guarantees on-time departures for morning expresses.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
    {
      stationCode: 'HAS',
      name: 'Hassan Jn.',
      fullName: 'Hassan Junction Railway Station',
      division: 'Mysuru Division (MYS)',
      railwayZone: 'South Western Railway (SWR)',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'LOW',
      assetHealthPct: 94,
      openTasks: 5,
      activeBlocks: 2,
      elevationMeters: 958,
      kmFromSbc: 254,
      tracks: 6,
      platforms: 3,
      trackStatus: 'Tri-junction connecting Bengaluru, Mysuru, Arsikere & Sakleshpur routes',
      blockSections: 'HAS–SKLR Ghat Gateway Section with heavy freight traffic',
      electrificationStatus: '25 kV AC 50 Hz with Hassan Traction Sub-Station',
      signallingStatus: 'Electronic Interlocking with CTC interface',
      telecomStatus: 'OFC digital network and microwave relay tower',
      pointsAndCrossings: '24 turnout switches with remote electrical control',
      assetHealth: [
        { name: 'Junction Track Layout', category: 'Track', status: 'GREEN', healthScore: 93, summary: 'Heavy freight line rails in good gauge' },
        { name: 'Hassan 220/25 kV TSS', category: 'OHE', status: 'GREEN', healthScore: 97, summary: 'Power transformer running at 62% load factor' },
        { name: 'Signalling Interlocking', category: 'Signals', status: 'GREEN', healthScore: 95, summary: 'Electronic interlocking with dual fallback' },
        { name: 'Junction Points', category: 'Points & Crossings', status: 'GREEN', healthScore: 91, summary: 'Diamond crossings and slip switches inspected' },
        { name: 'Divisional Telecom Trunk', category: 'Telecom', status: 'GREEN', healthScore: 98, summary: 'Full digital connectivity with Mysuru Control' },
        { name: 'Banker Locomotive Sidings', category: 'Structures', status: 'GREEN', healthScore: 96, summary: 'Stabling line for ghat banker locomotives clear' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-HAS-016',
          defectType: 'Diamond Crossing Flange Groove Check',
          assetAffected: 'Diamond Crossing DC-03',
          location: 'Hassan North Junction Throat',
          severity: 'MEDIUM',
          status: 'UNDER REVIEW',
          reportedTime: 'Today 09:10 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Engineering',
          operationalImpact: 'Check clearance on heavy iron-ore train transit route',
        },
      ],
      maintenance: {
        engineeringTasks: 2,
        tractionTasks: 1,
        signalTelecomTasks: 2,
        openTasksCount: 5,
        criticalTasksCount: 0,
        overdueTasksCount: 0,
        plannedTasksCount: 5,
        requiredBlocksCount: 2,
      },
      trainImpact: {
        affectedTrains: 1,
        expectedDelayMin: 4,
        activeConflicts: 0,
        blockImpact: 'LOW',
        trainSummary: 'Goods train held at outer home 4 mins for junction clearance',
      },
      aiRecommendation: 'Coordinate diamond crossing ultrasonic testing with scheduled banker engine positioning block.',
      aiDecisionExplanation: {
        asset: 'Diamond Crossing DC-03',
        defect: 'Check rail groove depth clearance 42mm within 45mm maximum tolerance',
        maintenanceTask: 'Grinding of nose and check rail tightening',
        blockRequirement: '50-minute junction throat possession',
        trainImpact: 'Scheduled in freight transfer lull between passenger arrivals',
        aiOptimization: 'Eliminates diamond crossing wear under heavy goods traffic',
        assetAvailability: 'Ensures zero delay for downhill ghat container consists',
        rationale: 'Diamond crossings bear intense dynamic load from heavy mineral trains bound for Mangaluru Port.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
    {
      stationCode: 'SKLR',
      name: 'Sakleshpur',
      fullName: 'Sakleshpur Railway Station (Ghat Gateway)',
      division: 'Mysuru Division (MYS)',
      railwayZone: 'South Western Railway (SWR)',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'HIGH',
      assetHealthPct: 92,
      openTasks: 7,
      activeBlocks: 3,
      elevationMeters: 956,
      kmFromSbc: 296,
      tracks: 5,
      platforms: 2,
      trackStatus: 'Gateway to Western Ghats 1 in 50 mountain pass; compulsory brake feel testing',
      blockSections: 'SKLR–SBHR Mountain Ghat Block Section with Catch Sidings',
      electrificationStatus: '25 kV AC 50 Hz Energized (2024 Commissioned); Banker Loco Power',
      signallingStatus: 'Electronic Interlocking with Catch Siding Controls & Gradient Warnings',
      telecomStatus: 'Dual OFC with VHF Duplex Radio & Ghat Walkie-Talkie repeater',
      pointsAndCrossings: '16 turnout switches including high-speed catch siding diverge switches',
      assetHealth: [
        { name: 'Ghat Descent Track Section', category: 'Track', status: 'YELLOW', healthScore: 86, summary: 'Defect DEF-024 active on SKLR–SBHR mountain transition curve' },
        { name: '25 kV Catenary & Banker Feeder', category: 'OHE', status: 'GREEN', healthScore: 94, summary: 'Mountain pass catenary tension monitored by automatic weight sensors' },
        { name: 'Catch Siding Interlocking', category: 'Signals', status: 'YELLOW', healthScore: 88, summary: 'Signal DEF-031 under review for catch siding relay test' },
        { name: 'Points & Catch Siding Switches', category: 'Points & Crossings', status: 'GREEN', healthScore: 91, summary: 'Emergency runaway catch siding spring switch verified' },
        { name: 'Ghat VHF & Optical Telecom', category: 'Telecom', status: 'GREEN', healthScore: 96, summary: 'Tunnel repeater transmitters operating with uninterrupted DC backup' },
        { name: 'Banker Locomotive Depot', category: 'Structures', status: 'GREEN', healthScore: 95, summary: 'WDG-4 / WAG-9 triple-banker locomotive sets operational' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-024',
          defectType: 'Track Geometry Mountain Curve Defect',
          assetAffected: 'Track Section SKLR-SBHR KM 218/4',
          location: 'KM 218/4 - 219/1 Down Mountain Line',
          severity: 'CRITICAL',
          status: 'OPEN',
          reportedTime: 'Today 05:15 IST',
          dueDate: 'Today',
          responsibleDepartment: 'Engineering',
          operationalImpact: 'Speed restriction clamped to 20 km/h; mandatory brake feel test required',
        },
        {
          defectId: 'DEF-031',
          defectType: 'Catch Siding Signal Equipment Warning',
          assetAffected: 'Catch Siding Relay Interlocking',
          location: 'Sakleshpur Outer Mountain Descent',
          severity: 'MEDIUM',
          status: 'UNDER REVIEW',
          reportedTime: 'Today 06:40 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Signal & Telecom',
          operationalImpact: 'Precautionary signal aspect checks on downhill descent entry',
        },
        {
          defectId: 'DEF-038',
          defectType: 'OHE Mountain Tunnel Mast Insulator Inspection',
          assetAffected: 'Tunnel 1 OHE Cantilever Mast',
          location: 'KM 220/2 Tunnel Entry',
          severity: 'MEDIUM',
          status: 'SCHEDULED',
          reportedTime: 'Yesterday 17:30 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Traction Distribution',
          operationalImpact: 'Requires 60-minute tower wagon possession for soot cleaning',
        },
      ],
      maintenance: {
        engineeringTasks: 3,
        tractionTasks: 2,
        signalTelecomTasks: 2,
        openTasksCount: 7,
        criticalTasksCount: 1,
        overdueTasksCount: 1,
        plannedTasksCount: 5,
        requiredBlocksCount: 3,
      },
      trainImpact: {
        affectedTrains: 1,
        expectedDelayMin: 8,
        activeConflicts: 1,
        blockImpact: 'MEDIUM',
        trainSummary: 'Train 16585 Bengaluru–Mangaluru Exp slowed 8 mins on descent for brake test',
      },
      aiRecommendation: 'Combine the identified maintenance tasks into a single corridor block to reduce duplicate blocks and minimize train conflicts.',
      aiDecisionExplanation: {
        asset: 'Track Section SKLR-SBHR & Tunnel 1 OHE',
        defect: 'Track geometry defect DEF-024 & OHE cantilever inspection DEF-038',
        maintenanceTask: 'Engineering track tamping + TRD tower wagon insulator cleaning',
        blockRequirement: 'Single 120-minute unified mountain corridor block',
        trainImpact: 'Protects Train 16585 while holding freight consist 12 mins at Hassan',
        aiOptimization: 'RailOpt AI OR-Tools CP-SAT merged Civil, TRD, and S&T into one coordinated block',
        assetAvailability: 'Restores 98% track availability across the critical 1 in 50 ghat pass',
        rationale: 'Running separate possessions would shut down the mountain pass twice for 240 minutes. Coordinated scheduling cuts total line downtime by 50% and preserves passenger schedules.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
    {
      stationCode: 'SBHR',
      name: 'Subrahmanya Road',
      fullName: 'Subrahmanya Road Railway Station (Ghat Foothills)',
      division: 'Mysuru Division (MYS)',
      railwayZone: 'South Western Railway (SWR)',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'HIGH',
      assetHealthPct: 91,
      openTasks: 6,
      activeBlocks: 2,
      elevationMeters: 113,
      kmFromSbc: 351,
      tracks: 5,
      platforms: 3,
      trackStatus: 'Banker locomotive detachment point for downhill trains; attachment for uphill',
      blockSections: 'SBHR–SKLR Mountain Ghat Section & SBHR–KBPR Coastal Plain Section',
      electrificationStatus: '25 kV AC 50 Hz with Subrahmanya Road 220/25 kV Traction Sub-Station',
      signallingStatus: 'Electronic Interlocking with Catch Siding Release Circuits',
      telecomStatus: 'OFC digital network and emergency mountain rescue radio base',
      pointsAndCrossings: '18 turnout switches with banker reversal crossover lines',
      assetHealth: [
        { name: 'Banker Crossover Track', category: 'Track', status: 'GREEN', healthScore: 92, summary: 'Banker locomotive loop lines in excellent alignment' },
        { name: 'Subrahmanya Road 220/25 kV TSS', category: 'OHE', status: 'GREEN', healthScore: 96, summary: 'TSS supplying robust 25 kV AC to entire ghat section' },
        { name: 'Catch Siding Release Signals', category: 'Signals', status: 'YELLOW', healthScore: 85, summary: 'Downhill catch siding track circuit tuning in progress' },
        { name: 'Banker Crossover Points', category: 'Points & Crossings', status: 'GREEN', healthScore: 91, summary: 'Heavy-duty point machines for 120-tonne electric locomotives' },
        { name: 'Emergency Mountain VHF Link', category: 'Telecom', status: 'GREEN', healthScore: 98, summary: 'Dedicated VHF channel linking all 4 ghat cabins' },
        { name: 'Netravati River Viaduct', category: 'Structures', status: 'GREEN', healthScore: 94, summary: 'Deep foundation viaduct pier structural health clear' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-SBHR-021',
          defectType: 'Banker Reversal Switch Point Motor Contact',
          assetAffected: 'Point 14A Banker Siding',
          location: 'Subrahmanya Road Yard North Throat',
          severity: 'HIGH',
          status: 'OPEN',
          reportedTime: 'Today 06:20 IST',
          dueDate: 'Today',
          responsibleDepartment: 'Signal & Telecom',
          operationalImpact: 'Requires manual cranking caution for banker loco detachment',
        },
        {
          defectId: 'DEF-SBHR-028',
          defectType: 'TSS Feeder Circuit Breaker Inspection',
          assetAffected: 'TSS 25 kV Vacuum Circuit Breaker',
          location: 'Subrahmanya Road Sub-Station',
          severity: 'MEDIUM',
          status: 'UNDER REVIEW',
          reportedTime: 'Yesterday 16:10 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Traction Distribution',
          operationalImpact: 'Planned oil pressure and SF6 gas pressure audit',
        },
      ],
      maintenance: {
        engineeringTasks: 2,
        tractionTasks: 2,
        signalTelecomTasks: 2,
        openTasksCount: 6,
        criticalTasksCount: 1,
        overdueTasksCount: 0,
        plannedTasksCount: 5,
        requiredBlocksCount: 2,
      },
      trainImpact: {
        affectedTrains: 1,
        expectedDelayMin: 6,
        activeConflicts: 0,
        blockImpact: 'MEDIUM',
        trainSummary: 'Banker detachment on Train 16585 delayed 6 mins during manual point lock verification',
      },
      aiRecommendation: 'Overhaul Point 14A motor contact assembly during the scheduled 10:30–11:45 banker locomotive turnaround window.',
      aiDecisionExplanation: {
        asset: 'Point 14A Banker Siding',
        defect: 'Oxidized contact fingers causing high resistance on throw circuit',
        maintenanceTask: 'Point machine contact finger block replacement',
        blockRequirement: '35-minute yard crossover block',
        trainImpact: 'Zero mainline express detention; executed between banker turns',
        aiOptimization: 'Automated block coordination ensures rapid return of banker locos to Sakleshpur',
        assetAvailability: 'Restores automatic route locking for uphill banker attachments',
        rationale: 'Swift banker detachment is vital to maintain ghat headway and prevent train accumulation at foothills.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
    {
      stationCode: 'KBPR',
      name: 'Kabakaputtur',
      fullName: 'Kabaka Puttur Railway Station',
      division: 'Mysuru Division (MYS)',
      railwayZone: 'South Western Railway (SWR)',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'LOW',
      assetHealthPct: 93,
      openTasks: 3,
      activeBlocks: 1,
      elevationMeters: 68,
      kmFromSbc: 393,
      tracks: 3,
      platforms: 2,
      trackStatus: 'Single broad gauge line with crossing loop in coastal plain terrain',
      blockSections: 'KBPR–BNTL Absolute Block Section',
      electrificationStatus: '25 kV AC 50 Hz Catenary fully operational',
      signallingStatus: 'Electronic Interlocking with Multi-Aspect Colour Light Signals',
      telecomStatus: 'OFC digital network and VHF communications',
      pointsAndCrossings: '8 turnout switches',
      assetHealth: [
        { name: 'Plain Track Section', category: 'Track', status: 'GREEN', healthScore: 93, summary: 'Clean drainage and firm embankment along cashew plantations' },
        { name: 'OHE Catenary', category: 'OHE', status: 'GREEN', healthScore: 95, summary: 'Contact wire height verified across highway overbridge' },
        { name: 'Signalling Hardware', category: 'Signals', status: 'GREEN', healthScore: 94, summary: 'Axle counter evaluator functioning nominally' },
        { name: 'Point Machines', category: 'Points & Crossings', status: 'GREEN', healthScore: 91, summary: 'Loop line point machines verified' },
        { name: 'Telecom Infrastructure', category: 'Telecom', status: 'GREEN', healthScore: 97, summary: 'Digital channel clear to Mysuru & Palakkad controls' },
        { name: 'Embankment & Culverts', category: 'Structures', status: 'GREEN', healthScore: 92, summary: 'Monsoon drainage culvert cleared' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-KBPR-011',
          defectType: 'Axle Counter Evaluator Power Ripple',
          assetAffected: 'Dual Axle Counter Evaluator Line 1',
          location: 'Kabaka Puttur Relay Room',
          severity: 'MEDIUM',
          status: 'UNDER REVIEW',
          reportedTime: 'Today 08:05 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Signal & Telecom',
          operationalImpact: 'Secondary DC power supply ripple; primary UPS healthy',
        },
      ],
      maintenance: {
        engineeringTasks: 1,
        tractionTasks: 1,
        signalTelecomTasks: 1,
        openTasksCount: 3,
        criticalTasksCount: 0,
        overdueTasksCount: 0,
        plannedTasksCount: 3,
        requiredBlocksCount: 1,
      },
      trainImpact: {
        affectedTrains: 0,
        expectedDelayMin: 0,
        activeConflicts: 0,
        blockImpact: 'LOW',
        trainSummary: 'All coastal passenger trains operating on time',
      },
      aiRecommendation: 'Replace secondary DC power filter module in axle counter rack during routine daytime S&T visit.',
      aiDecisionExplanation: {
        asset: 'Axle Counter Power Supply Rack',
        defect: 'Capacitor ripple on 24V DC auxiliary rail',
        maintenanceTask: 'Filter capacitor module hot-swap',
        blockRequirement: 'Zero track possession needed',
        trainImpact: 'Zero train delay',
        aiOptimization: 'Eliminates risk of false axle counter track occupancy indication',
        assetAvailability: 'Continuous 100% block detection availability',
        rationale: 'Preventing spurious axle counter resets guarantees uninterrupted line clearance for approaching express trains.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
    {
      stationCode: 'BNTL',
      name: 'Bantawala',
      fullName: 'Bantawala Railway Station',
      division: 'Mysuru Division (MYS)',
      railwayZone: 'South Western Railway (SWR)',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'LOW',
      assetHealthPct: 92,
      openTasks: 4,
      activeBlocks: 1,
      elevationMeters: 35,
      kmFromSbc: 418,
      tracks: 3,
      platforms: 2,
      trackStatus: 'Single line with crossing facility approaching Mangaluru junction network',
      blockSections: 'BNTL–MAJN SWR/SR Inter-Zonal Block Section',
      electrificationStatus: '25 kV AC 50 Hz Catenary energized',
      signallingStatus: 'Electronic Interlocking with Panel Operation',
      telecomStatus: 'OFC digital network linked to SWR Mysuru and SR Palakkad controls',
      pointsAndCrossings: '8 turnout switches',
      assetHealth: [
        { name: 'Track & Netravati Basin Rails', category: 'Track', status: 'GREEN', healthScore: 92, summary: 'Embankment stable in coastal river flood basin' },
        { name: 'OHE Section Isolators', category: 'OHE', status: 'GREEN', healthScore: 94, summary: 'Sectioning post isolators tested' },
        { name: 'Interlocking Panel', category: 'Signals', status: 'GREEN', healthScore: 93, summary: 'Panel indicators and block bells functional' },
        { name: 'Point Machines', category: 'Points & Crossings', status: 'YELLOW', healthScore: 84, summary: 'Facing point 3A microswitch contact worn' },
        { name: 'Telecom & Control Radio', category: 'Telecom', status: 'GREEN', healthScore: 96, summary: 'Radio channel loud and clear' },
        { name: 'Bridge Piers over Netravati Branch', category: 'Structures', status: 'GREEN', healthScore: 91, summary: 'Scour monitoring gauges within normal watermark' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-BNTL-009',
          defectType: 'Point Machine Microswitch Resistance',
          assetAffected: 'Point Switch 3A Crossing Loop',
          location: 'Bantawala West Approach',
          severity: 'MEDIUM',
          status: 'OPEN',
          reportedTime: 'Today 07:30 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Signal & Telecom',
          operationalImpact: 'Facing switch detection delayed 2 seconds during reversal',
        },
      ],
      maintenance: {
        engineeringTasks: 1,
        tractionTasks: 1,
        signalTelecomTasks: 2,
        openTasksCount: 4,
        criticalTasksCount: 0,
        overdueTasksCount: 0,
        plannedTasksCount: 4,
        requiredBlocksCount: 1,
      },
      trainImpact: {
        affectedTrains: 1,
        expectedDelayMin: 3,
        activeConflicts: 0,
        blockImpact: 'LOW',
        trainSummary: 'Mangaluru–Bengaluru Gommateshwara Express delayed 3 mins at loop crossing',
      },
      aiRecommendation: 'Service and adjust microswitch contacts on Point 3A during afternoon crossing gap.',
      aiDecisionExplanation: {
        asset: 'Point 3A Microswitch',
        defect: 'Pitted internal microswitch contacts causing sluggish reverse detection',
        maintenanceTask: 'Switch contact adjustment and contact cleaner spray',
        blockRequirement: '30-minute crossing loop block',
        trainImpact: 'Absorbed in coastal corridor timetable buffer',
        aiOptimization: 'Restores crisp 3-second point throw confirmation',
        assetAvailability: 'Eliminates loop entry caution orders',
        rationale: 'Speedy point detection ensures rapid clearing of mainline for nonstop coastal superfast expresses.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
    {
      stationCode: 'MAJN',
      name: 'Mangaluru Jn.',
      fullName: 'Mangaluru Junction Railway Station (SWR / SR Interchange)',
      division: 'Palakkad Division (PGT)',
      railwayZone: 'Southern Railway (SR) / SWR Interchange',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'LOW',
      assetHealthPct: 94,
      openTasks: 5,
      activeBlocks: 2,
      elevationMeters: 18,
      kmFromSbc: 437,
      tracks: 8,
      platforms: 3,
      trackStatus: 'Major coastal junction linking Konkan Railway, Southern Railway & SWR',
      blockSections: 'MAJN–MAQ Double Line Section & Konkan Railway Thokur Section',
      electrificationStatus: '25 kV AC 50 Hz with continuous catenary across all tracks',
      signallingStatus: 'Electronic Interlocking with Panel Operation & Route Indication',
      telecomStatus: 'Tri-railway telecom hub (SWR, SR, KRCL) with optical fibre interfaces',
      pointsAndCrossings: '36 turnout switches with motorized detection',
      assetHealth: [
        { name: 'Junction Throat Tracks', category: 'Track', status: 'GREEN', healthScore: 94, summary: 'Heavy traffic junction track in good alignment' },
        { name: 'OHE Inter-Zonal Catenary', category: 'OHE', status: 'GREEN', healthScore: 95, summary: 'Sectioning insulator between SWR and SR feeder in balance' },
        { name: 'Electronic Interlocking', category: 'Signals', status: 'GREEN', healthScore: 96, summary: 'Junction route setting system operating nominally' },
        { name: 'Turnouts & Crossings', category: 'Points & Crossings', status: 'YELLOW', healthScore: 85, summary: 'Platform 2 south turnout frog showing 3mm wheel gouge wear' },
        { name: 'Tri-Zonal Telecom Network', category: 'Telecom', status: 'GREEN', healthScore: 98, summary: 'Inter-divisional communication lines clear' },
        { name: 'Netravati Estuary Bridges', category: 'Structures', status: 'GREEN', healthScore: 93, summary: 'Tidal salt-spray anti-corrosion coating inspected' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-MAJN-019',
          defectType: 'Turnout Frog Rail Nose Surface Wear',
          assetAffected: 'Turnout Frog 22B Platform 2 Lead',
          location: 'Mangaluru Jn South Throat',
          severity: 'MEDIUM',
          status: 'UNDER REVIEW',
          reportedTime: 'Today 06:05 IST',
          dueDate: 'In 2 days',
          responsibleDepartment: 'Engineering',
          operationalImpact: '15 km/h platform entry caution until resurfaced',
        },
      ],
      maintenance: {
        engineeringTasks: 2,
        tractionTasks: 1,
        signalTelecomTasks: 2,
        openTasksCount: 5,
        criticalTasksCount: 0,
        overdueTasksCount: 0,
        plannedTasksCount: 5,
        requiredBlocksCount: 2,
      },
      trainImpact: {
        affectedTrains: 2,
        expectedDelayMin: 4,
        activeConflicts: 0,
        blockImpact: 'LOW',
        trainSummary: 'Intercity expresses entering on Platform 2 observing 15 km/h turnout caution',
      },
      aiRecommendation: 'Perform in-situ weld metal deposition and grinding on Turnout Frog 22B during night freight window (01:00–02:45).',
      aiDecisionExplanation: {
        asset: 'Turnout Frog 22B',
        defect: 'Frog nose depression 3.1mm on 1:12 switch lead',
        maintenanceTask: 'In-situ electric arc weld buildup and precision grinding',
        blockRequirement: '105-minute platform throat block',
        trainImpact: 'Zero passenger train delay; scheduled in empty platform interval',
        aiOptimization: 'Restores 30 km/h turnout speed, eliminating platform entry delays',
        assetAvailability: 'Extends turnout frog lifecycle by 24 months',
        rationale: 'Reconditioning turnout crossings prevents high-impact wheel battering from coastal heavy express rakes.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
    {
      stationCode: 'MAQ',
      name: 'Mangaluru Central',
      fullName: 'Mangaluru Central Terminal Railway Station',
      division: 'Palakkad Division (PGT)',
      railwayZone: 'Southern Railway (SR)',
      operationalStatus: 'OPERATIONAL',
      riskLevel: 'LOW',
      assetHealthPct: 96,
      openTasks: 4,
      activeBlocks: 1,
      elevationMeters: 12,
      kmFromSbc: 356,
      tracks: 10,
      platforms: 5,
      trackStatus: 'Terminal station with 5 passenger platforms, coaching depot & pit lines',
      blockSections: 'MAQ–MAJN Terminal Approach Section',
      electrificationStatus: '25 kV AC 50 Hz with full terminal yard electrification',
      signallingStatus: 'Electronic Interlocking with Terminal Buffer Stop Track Circuits',
      telecomStatus: 'OFC digital network and terminal passenger information display links',
      pointsAndCrossings: '26 turnout switches with hydraulic buffer protection',
      assetHealth: [
        { name: 'Terminal Platform Lines', category: 'Track', status: 'GREEN', healthScore: 97, summary: 'All 5 platform bay lines clean and inspected' },
        { name: 'Terminal OHE Catenary', category: 'OHE', status: 'GREEN', healthScore: 96, summary: 'End-of-line catenary tensioners and earthing verified' },
        { name: 'Electronic Interlocking', category: 'Signals', status: 'GREEN', healthScore: 97, summary: 'Terminal route relay system functioning without fault' },
        { name: 'Terminal Throat Turnouts', category: 'Points & Crossings', status: 'GREEN', healthScore: 94, summary: 'All switch motors lubricated and tested' },
        { name: 'Telecom & Passenger Info Systems', category: 'Telecom', status: 'GREEN', healthScore: 99, summary: 'Station audio announcements and train boards live' },
        { name: 'Coaching Depot & Pit Lines', category: 'Structures', status: 'GREEN', healthScore: 95, summary: 'Washing lines and watering hydrants verified' },
      ],
      activeDefects: [
        {
          defectId: 'DEF-MAQ-012',
          defectType: 'Platform 3 Watering Hydrant Pipe Valve Leak',
          assetAffected: 'Coach Watering Hydrant Line 3',
          location: 'Mangaluru Central Platform 3 North End',
          severity: 'LOW',
          status: 'SCHEDULED',
          reportedTime: 'Yesterday 19:15 IST',
          dueDate: 'Tomorrow',
          responsibleDepartment: 'Engineering',
          operationalImpact: 'Watering operations shifted to auxiliary hydrant; no train delay',
        },
      ],
      maintenance: {
        engineeringTasks: 2,
        tractionTasks: 1,
        signalTelecomTasks: 1,
        openTasksCount: 4,
        criticalTasksCount: 0,
        overdueTasksCount: 0,
        plannedTasksCount: 4,
        requiredBlocksCount: 1,
      },
      trainImpact: {
        affectedTrains: 0,
        expectedDelayMin: 0,
        activeConflicts: 0,
        blockImpact: 'LOW',
        trainSummary: 'All terminating and originating expresses on time; rakes watered and turned around',
      },
      aiRecommendation: 'Replace Platform 3 hydrant isolation valve during coaching turnaround interval.',
      aiDecisionExplanation: {
        asset: 'Platform 3 Hydrant Line',
        defect: 'Gasket wear on 50mm quick-coupling valve',
        maintenanceTask: 'Gasket replacement and pressure test',
        blockRequirement: 'Zero track possession needed',
        trainImpact: 'Zero train delay',
        aiOptimization: 'Pre-empts water wastage and maintains 10-minute rake watering schedule',
        assetAvailability: 'Full passenger amenities maintained',
        rationale: 'Quick turnaround servicing ensures passenger express rakes depart on schedule for the overnight run back to Bengaluru.',
      },
      dataStatus: 'SYNTHETIC DEMO DATA',
    },
  ],
}

export function getStationByCode(code: string): StationData | undefined {
  return ROUTE_NETWORK.stations.find((s) => s.stationCode.toUpperCase() === code.toUpperCase())
}

export function getWesternGhatsInfo(): WesternGhatsData {
  return ROUTE_NETWORK.westernGhats
}
