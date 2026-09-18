const BASE = '/api'

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!res.ok) throw new Error(`${path} -> ${res.status}`)
  return res.json()
}

export interface Meta {
  app: string
  station_code: string
  station_name: string
  disclaimer: string
  ortools_available: boolean
  optimization_engine: string
  zones: string[]
  departments: string[]
}

export interface Asset {
  asset_id: string
  asset_type: string
  department: string
  zone: string
  location_km: number
  criticality: number
  health_score: number
  failure_probability: number
  availability: number
  age_years: number
  previous_failures: number
  defect_count: number
  last_maintenance_date: string
  next_due_date: string
  ml_prediction?: { day_7: number; day_30: number; day_60: number }
}

export interface Task {
  task_id: string
  asset_id: string
  department: string
  zone: string
  task_type: string
  defect_description: string
  criticality: number
  urgency: number
  safety_risk: number
  overdue_days: number
  estimated_duration: number
  required_block_duration: number
  failure_probability: number
  status: string
  priority_score: number
  priority_breakdown: Record<string, number>
  priority_reasons: string[]
}

export interface ScheduleEntry {
  task_id: string
  asset_id: string
  department: string
  zone: string
  block_id: string
  scheduled_start: string
  scheduled_end: string
  priority_score: number
  train_impact_score: number
  coordinated_departments: string[]
  multi_department_block: boolean
  explanation: string[]
}

export interface OptimizeResult {
  run_id: string
  engine: string
  status: string
  considered_tasks: number
  considered_blocks: number
  scheduled_count: number
  multi_department_blocks: number
  schedule: ScheduleEntry[]
}

export interface DashboardKPIs {
  asset_availability_pct: number
  block_utilization_pct: number
  critical_tasks: number
  overdue_tasks: number
  blocks_optimized: number
  multi_department_blocks: number
  train_conflicts_avoided: number
  tasks_scheduled: number
  tasks_pending_total: number
}

export interface DashboardResponse {
  kpis: DashboardKPIs
  zones: { zone: string; open_tasks: number; overdue_tasks: number; avg_priority: number }[]
}

export interface SimulationSide {
  label: string
  total_blocks: number
  total_block_hours: number
  critical_tasks_completed: number
  train_conflicts: number
  asset_downtime_hours: number
  asset_availability_pct: number
  multi_department_blocks: number
  tasks_completed: number
}

export interface SimulationResponse {
  manual: SimulationSide
  ai: SimulationSide
  improvement: {
    blocks_reduced_pct: number
    block_hours_reduced_pct: number
    train_conflicts_reduced_pct: number
    availability_gain_pct_points: number
  }
}

export interface EmergencyScenario {
  id: string
  title: string
  train_id: string
  train_name: string
  train_type: string
  zone: string
  track: string
  location_km: number
  possible_cause: string
  initial_speed_kmh: number
  current_speed_kmh: number
  severity: string
  passengers: number
  crew: string[]
  icon: string
  description: string
}

export interface ApproachingTrain {
  train_id: string
  train_name: string
  train_type: string
  distance_km: number
  current_speed_kmh: number
  eta_minutes: number
  action: 'HOLD' | 'REROUTE' | 'CONTINUE' | 'ALTERNATE_ROUTE'
  action_level: 'RED' | 'YELLOW' | 'GREEN'
  safe_location: string
  passengers: number
  platform_affected: string
  advisory: string
}

export interface RescueResource {
  id: string
  name: string
  category: string
  eta_minutes: number
  location_base: string
  capacity: string
  status: string
  icon: string
}

export interface Hospital {
  id: string
  name: string
  type: string
  base_distance_km: number
  beds_available: number
  icu_beds: number
  blood_bank: string
  contact: string
  status: string
}

export interface StrandedStep {
  title: string
  status: string
  summary: string
  details: string[]
}

export interface StrandedProtocol {
  step_1: StrandedStep
  step_2: StrandedStep
  step_3: StrandedStep
  step_4: StrandedStep
  step_5: StrandedStep
}

export interface PassengerAdvisory {
  target_audience: string
  badge: string
  badge_color: 'red' | 'amber' | 'blue' | 'green'
  headline: string
  delay_estimate: string
  platform_action: string
  instruction: string
  connecting_advice: string
  next_update_seconds: number
}

export interface WhatIfSide {
  label: string
  trains_affected: number
  major_conflicts: number
  network_delay_minutes: number
  average_passenger_delay_minutes: number
  rescue_dispatch_time_minutes: number
  platform_gridlocks: number
  safety_bubble_time: string
}

export interface WhatIfResponse {
  scenario: EmergencyScenario
  time_horizon_min: number
  before_ai: WhatIfSide
  with_ai: WhatIfSide
  improvements: {
    delay_reduction_pct: number
    trains_shielded_pct: number
    zero_conflicts_guarantee: boolean
    rescue_dispatch_speedup: string
  }
}

export interface RecoveryAction {
  type: string
  action: string
  rationale: string
  impact: string
}

export interface RecoveryPlan {
  status: string
  engine: string
  objective_score: number
  actions: RecoveryAction[]
  kpi_recovery_projection: {
    normal_asset_availability_pct: number
    emergency_dip_pct: number
    post_recovery_availability_pct: number
    time_to_full_recovery_min: number
  }
}

export interface SeverityEngine {
  composite_score: number
  classification: string
  color: 'red' | 'amber' | 'yellow' | 'green'
  metrics: {
    passenger_impact: number
    train_proximity: number
    track_blockage: number
    medical_requirement: number
    network_disruption: number
  }
}

export interface EmergencyStatusResponse {
  mode: 'NORMAL' | 'EMERGENCY' | 'RECOVERY'
  active_scenario_id: string
  active_scenario: EmergencyScenario
  corridor_protected: boolean
  rescue_dispatched: boolean
  network_reoptimized: boolean
  last_updated: string
  dispatched_resources: string[]
  available_scenarios: EmergencyScenario[]
  severity: SeverityEngine
  approaching_trains: ApproachingTrain[]
  rescue_resources: RescueResource[]
  hospitals: Hospital[]
  stranded_protocol: StrandedProtocol
  advisories: PassengerAdvisory[]
  what_if_preview: WhatIfResponse
  recovery_plan: RecoveryPlan
  disclaimer: string
}

export interface InfrastructureStation {
  id: string
  stationCode: string
  name: string
  type: string
  section: string
  kmFrom: number
  kmTo: number
  trackId: string
  direction: string
  railwayZone: string
  railwayDivision: string
  elevationMeters: number
  coordinates: { lat: number; lng: number }
  platforms: number
  tracks: number
  electrification: string
  signalling: string
  specialRules?: string[]
  source: string
  sourceDate: string
  verifiedAt: string
  verificationStatus: 'VERIFIED' | 'PARTIALLY VERIFIED' | 'SIMULATION' | 'UNAVAILABLE'
}

export interface InfrastructureTrack {
  id: string
  name: string
  type: string
  stationCode: string
  section: string
  kmFrom: number
  kmTo: number
  trackId: string
  direction: string
  railwayZone: string
  railwayDivision: string
  gauge: string
  speedLimitKmh: number
  gradient: string
  tunnelsCount?: number
  bridgesCount?: number
  purpose?: string
  status: string
  source: string
  sourceDate: string
  verifiedAt: string
  verificationStatus: 'VERIFIED' | 'PARTIALLY VERIFIED' | 'SIMULATION' | 'UNAVAILABLE'
}

export interface InfrastructureTunnel {
  id: string
  tunnelNumber: number
  name: string
  section: string
  kmFrom: number
  kmTo: number
  lengthMeters: number
  rockType: string
  waterIngressSensors: string
  drainageCondition: string
  lightingStatus: string
  verificationStatus: string
  source: string
  sourceDate: string
  verifiedAt: string
}

export interface InfrastructureBridge {
  id: string
  bridgeNumber: string
  name: string
  section: string
  kmLocation: number
  type: string
  spanMeters: string
  heightAboveRavineMeters?: number
  scourSensors?: string
  waterLevelSensors?: string
  windVelocityGauge?: string
  structuralHealth: string
  verificationStatus: string
  source: string
  sourceDate: string
  verifiedAt: string
}

export interface InfrastructureOHE {
  id: string
  name: string
  type: 'TSS' | 'SP' | 'SSP'
  stationCode: string
  section: string
  kmLocation: number
  gridSupply?: string
  transformerRatingMVA?: string
  voltageTelemetryKV: number
  loadCurrentA?: number
  breakerStatus?: string
  switchingFunction?: string
  interrupterStatus?: string
  bridgingBreakerStatus?: string
  isolationStatus: string
  lastMaintenance: string
  verificationStatus: string
  source: string
  sourceDate: string
  verifiedAt: string
}

export interface DigitalTwinResponse {
  corridor: string
  totalDistanceKm: number
  ghatSectionDistanceKm: number
  rulingGradient: string
  electrification: string
  divisionsInvolved: string[]
  stations: InfrastructureStation[]
  tracks: InfrastructureTrack[]
  tunnels: InfrastructureTunnel[]
  bridges: InfrastructureBridge[]
  ohe: InfrastructureOHE[]
  disclaimer: string
}

export interface GhatRiskResponse {
  ghatRiskScore: number
  classification: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  color: 'green' | 'yellow' | 'orange' | 'red'
  actionSummary: string
  components: {
    weatherRisk: number
    geologicalRisk: number
    trackCivilRisk: number
    structuresRisk: number
  }
  rawTelemetry: any
  source: string
  verificationStatus: string
  verifiedAt: string
}

export interface GhatDrillResponse {
  drillId: string
  scenarioName: string
  timestamp: string
  step_1_detect: any
  step_2_localize: any
  step_3_identify_affected_trains: any
  step_4_four_station_network: any
  step_5_ohe_status: any
  step_6_response_resources: any
  step_7_cascading_impact: any
  step_8_recovery_plan: any
}

export interface FourStationNetwork {
  primaryControl: {
    stationName: string
    stationCode: string
    role: string
    division: string
    action: string
    ackStatus: string
    ackTimestamp?: string
  }
  secondaryControl: {
    stationName: string
    stationCode: string
    role: string
    division: string
    action: string
    ackStatus: string
    ackTimestamp?: string
  }
  upstreamStation: {
    stationName: string
    stationCode: string
    role: string
    division: string
    action: string
    ackStatus: string
    ackTimestamp?: string
  }
  downstreamStation: {
    stationName: string
    stationCode: string
    role: string
    division: string
    action: string
    ackStatus: string
    ackTimestamp?: string
  }
}

export interface EmergencyIncident {
  incidentId: string
  timestamp: string
  incidentType: string
  title: string
  latitude: number
  longitude: number
  routeKm: number
  routeKmFormatted?: string
  verificationStatus?: string
  approvalStatus?: string
  section: string
  trackId: string
  trackName: string
  direction: string
  assetId: string
  assetName: string
  severity: string
  confidence: number
  source: string
  affectedTrains: any[]
  fourStationNetwork: FourStationNetwork
  safetyBubble: {
    incidentZoneKm: string
    upstreamHoldSignal: string
    downstreamHoldSignal: string
    adjacentTrackStatus: string
    oheStatus: string
  }
  cascadingImpact: {
    primaryImpact: string
    secondaryImpact: string
    tertiaryImpact: string
    predictedTrainsAffected: number
    predictedDelayMinutes: number
    assetsAffected: number
  }
  responseUnits: any[]
  hospitals: any[]
  status: string
  escalationLevel: number
  acknowledgementStatus: string
  acknowledgementTimestamp?: string
  mode: string
}

export interface MultiAgencyContact {
  agency: string
  role: string
  contactRole: string
  channel: string
  status: string
}

export interface HospitalRecord {
  id: string
  name: string
  type: string
  nearestStationCode: string
  roadDistanceKm: number
  roadTravelTimeMinutes: number
  ambulanceAvailability: string
  emergencyDepartmentCapacity: string
  bloodBankStatus: string
  telephone: string
  verificationStatus: string
  source: string
  sourceDate: string
  verifiedAt: string
}

export interface FinalIncidentReport {
  reportId: string
  generatedAt: string
  incidentDetails: any
  operationalImpact: any
  disasterCoordinationAudit: any
  rootCauseAnalysis: any
  authorizedSignOff: any
}

export interface RetrospectiveScenario {
  scenarioId: string
  title: string
  date: string
  location: string
  disclaimer: string
  historicalFacts: string[]
  railoptApplicationDemonstration: any
}

export interface StationMasterConfig {
  role: string
  stationCode: string
  stationName: string
  officerName: string
  maskedPhone: string
  notificationMode: string
  provider: string
  isLiveConfigured: boolean
  targetSlaSeconds: number
}

export interface IncidentImpact {
  incidentId: string
  withoutAi: {
    label: string
    trainsAffected: number
    cumulativeDelayMinutes: number
    secondaryConflicts: number
    platformGridlocks: number
    rescueMobilizationMinutes: number
    safetyClampingTime: string
  }
  withAi: {
    label: string
    trainsAffected: number
    cumulativeDelayMinutes: number
    secondaryConflicts: number
    platformGridlocks: number
    rescueMobilizationMinutes: number
    safetyClampingTime: string
  }
  improvements: {
    delayReductionPct: number
    trainsShieldedPct: number
    secondaryCollisionsPrevented: boolean
    platformBottleneckResolved: boolean
  }
}

export interface IncidentTimelineEvent {
  time: string
  title: string
  desc: string
  actor: string
  status: string
}

export interface PlanApprovalResponse {
  status: string
  incidentId: string
  approvedBy: string
  timestamp: string
  message: string
  appliedActions: string[]
  recoveryOptimization?: any
}

export const api = {
  meta: () => req<Meta>('/meta'),
  generateData: () => req<any>('/generate-data', { method: 'POST', body: JSON.stringify({}) }),
  assets: (params: Record<string, string> = {}) => req<Asset[]>(`/assets?${new URLSearchParams(params)}`),
  tasks: (params: Record<string, string> = {}) => req<Task[]>(`/tasks?${new URLSearchParams(params)}`),
  blocks: (params: Record<string, string> = {}) => req<any[]>(`/blocks?${new URLSearchParams(params)}`),
  trains: (params: Record<string, string> = {}) => req<any[]>(`/trains?${new URLSearchParams(params)}`),
  dashboard: () => req<DashboardResponse>('/dashboard'),
  optimize: (weights?: Record<string, number>) =>
    req<OptimizeResult>('/optimize', { method: 'POST', body: JSON.stringify({ weights }) }),
  recommendations: (limit = 10) => req<ScheduleEntry[]>(`/recommendations?limit=${limit}`),
  weeklyPlan: () => req<Record<string, ScheduleEntry[]>>('/weekly-plan'),
  monthlyPlan: () => req<any>('/monthly-plan'),
  simulation: () => req<SimulationResponse>('/simulation', { method: 'POST' }),
  assetRisk: (assetId: string) => req<any>(`/asset-risk/${assetId}`),
  // Emergency Response OS APIs
  emergencyStatus: () => req<EmergencyStatusResponse>('/emergency/status'),
  emergencySetScenario: (scenario_id: string) =>
    req<EmergencyStatusResponse>('/emergency/scenario', { method: 'POST', body: JSON.stringify({ scenario_id }) }),
  emergencySetMode: (mode: 'NORMAL' | 'EMERGENCY' | 'RECOVERY') =>
    req<any>('/emergency/mode', { method: 'POST', body: JSON.stringify({ mode }) }),
  emergencyProtect: () => req<any>('/emergency/protect', { method: 'POST' }),
  emergencyDispatch: (resource_ids?: string[]) =>
    req<any>('/emergency/dispatch', { method: 'POST', body: JSON.stringify({ resource_ids }) }),
  emergencyRecover: () => req<any>('/emergency/recover', { method: 'POST' }),
  emergencyReset: () => req<EmergencyStatusResponse>('/emergency/reset', { method: 'POST' }),
  emergencySimulate: (scenario_id?: string, time_horizon_min = 30) =>
    req<WhatIfResponse>('/emergency/simulate', { method: 'POST', body: JSON.stringify({ scenario_id, time_horizon_min }) }),

  // Infrastructure Digital Twin APIs
  infrastructureRoute: () => req<DigitalTwinResponse>('/infrastructure/route'),
  infrastructureStations: () => req<InfrastructureStation[]>('/infrastructure/stations'),
  infrastructureTracks: () => req<InfrastructureTrack[]>('/infrastructure/tracks'),
  infrastructureAssets: () => req<any[]>('/infrastructure/assets'),
  infrastructureTunnels: () => req<InfrastructureTunnel[]>('/infrastructure/tunnels'),
  infrastructureBridges: () => req<InfrastructureBridge[]>('/infrastructure/bridges'),
  infrastructureOHE: () => req<InfrastructureOHE[]>('/infrastructure/ohe'),

  // Ghat Safety Intelligence APIs
  ghatRisk: () => req<GhatRiskResponse>('/ghat/risk'),
  ghatDrill: () => req<GhatDrillResponse>('/ghat/drill', { method: 'POST' }),
  ghatReset: () => req<GhatRiskResponse>('/ghat/reset', { method: 'POST' }),

  // Enterprise Emergency OS APIs
  emergencyIncidents: () => req<EmergencyIncident[]>('/emergency/incidents'),
  emergencyIncident: (id: string) => req<EmergencyIncident>(`/emergency/incidents/${id}`),
  emergencyTypes: () => req<any[]>('/emergency/types'),
  acknowledgeAlert: (incidentId: string, role = 'Station Master — On Duty') =>
    req<any>(`/emergency/alerts/${incidentId}/acknowledge`, { method: 'POST', body: JSON.stringify({ role }) }),
  escalateAlert: (incidentId: string) =>
    req<any>(`/emergency/alerts/${incidentId}/escalate`, { method: 'POST' }),
  emergencyHospitals: () => req<HospitalRecord[]>('/emergency/hospitals'),
  emergencyMultiAgency: () => req<MultiAgencyContact[]>('/emergency/multi-agency'),
  finalIncidentReport: (incidentId: string) => req<FinalIncidentReport>(`/emergency/report/${incidentId}`),
  retrospectiveSimulation: (scenarioId?: string) =>
    req<RetrospectiveScenario>(scenarioId ? `/emergency/retrospective?scenario_id=${scenarioId}` : '/emergency/retrospective'),
  stationJurisdiction: (stationCode: string) => req<any>(`/jurisdiction/station/${stationCode}`),

  // Station Master & Command Center APIs
  stationMasterConfig: () => req<StationMasterConfig>('/station-master/config'),
  testNotification: () => req<any>('/notifications/test', { method: 'POST' }),
  incidentImpact: (id: string) => req<IncidentImpact>(`/emergency/incidents/${id}/impact`),
  incidentAlerts: (id: string) => req<any>(`/emergency/incidents/${id}/alerts`),
  incidentResources: (id: string) => req<any>(`/emergency/incidents/${id}/resources`),
  incidentTimeline: (id: string) => req<IncidentTimelineEvent[]>(`/emergency/incidents/${id}/timeline`),
  approveEmergencyPlan: (id: string, approver?: string) =>
    req<PlanApprovalResponse>(`/emergency/incidents/${id}/approve-plan`, { method: 'POST', body: JSON.stringify({ approver }) }),
  recoverEmergencyIncident: (id: string) =>
    req<any>(`/emergency/incidents/${id}/recover`, { method: 'POST' }),

  // Operational Track Block What-If API
  trackBlockWhatIf: (params: { zone: string; track_id: string; duration_minutes: number; start_time?: string }) =>
    req<TrackBlockWhatIfResponse>('/whatif/track-block', { method: 'POST', body: JSON.stringify(params) }),

  // Dynamic Re-Planning Engine API
  replanTrainDelay: (train_id: string, delay_minutes: number) =>
    req<TrainDelayReplanResponse>('/replan/train-delay', { method: 'POST', body: JSON.stringify({ train_id, delay_minutes }) }),

  // Block Approvals API
  approveBlock: (block_id: string, data: { approved_by?: string; role?: string; notes?: string } = {}) =>
    req<any>(`/blocks/${block_id}/approve`, { method: 'POST', body: JSON.stringify(data) }),
  blockApprovals: () => req<BlockApprovalRecord[]>('/blocks/approvals'),

  // Computer Vision & IoT Telemetry API
  cvInspections: () => req<CVInspectionRecord[]>('/cv/inspections'),
  cvSimulateScan: (asset_id: string, inspection_type?: string) =>
    req<any>('/cv/simulate-scan', { method: 'POST', body: JSON.stringify({ asset_id, inspection_type }) }),
  iotSensors: () => req<IoTSensorRecord[]>('/iot/sensors'),
  iotTelemetry: (sensor_id: string, value: number) =>
    req<any>('/iot/telemetry', { method: 'POST', body: JSON.stringify({ sensor_id, value }) }),
  speedRestrictions: () => req<any[]>('/speed-restrictions'),

  // Railway AI Copilot Assistant API
  copilotQuery: (query: string, context?: any) =>
    req<CopilotQueryResponse>('/copilot/query', { method: 'POST', body: JSON.stringify({ query, context }) }),

  // Real Mobile Push Notifications & FCM Management (Section 4-20)
  getFcmStatus: () => req<FCMStatusResponse>('/notifications/fcm-status'),
  getDevices: () => req<DeviceRecord[]>('/notifications/devices'),
  registerDevice: (data: { device_name: string; fcm_token: string; role?: string; station?: string; user_id?: string }) =>
    req<any>('/notifications/register-device', { method: 'POST', body: JSON.stringify(data) }),
  unregisterDevice: (device_id: string) =>
    req<any>('/notifications/unregister-device', { method: 'POST', body: JSON.stringify({ device_id }) }),
  testMobileNotification: (data?: { device_id?: string; title?: string; message?: string }) =>
    req<any>('/notifications/test', { method: 'POST', body: JSON.stringify(data || {}) }),
  triggerEmergency: (data: EmergencyTriggerRequest) =>
    req<EmergencyTriggerResponse>('/emergency/trigger', { method: 'POST', body: JSON.stringify(data) }),
  getNotificationHistory: () => req<NotificationHistoryItem[]>('/notifications/history'),
  getNotificationLogs: (limit = 50) => req<any[]>(`/notifications/logs?limit=${limit}`),
  getEmergencyAlerts: (limit = 50) => req<any[]>(`/emergency/alerts?limit=${limit}`),
  acknowledgeEmergencyAlertMobile: (alert_id: string, data?: { role?: string; user_id?: string; device_id?: string }) =>
    req<any>(`/emergency/alerts/${alert_id}/acknowledge`, { method: 'POST', body: JSON.stringify(data || {}) }),

  // AI Track Defect Detection & Geo-Spatial Localization
  simulateTrackInspection: (payload?: { scenario_id?: string; latitude?: number; longitude?: number; source?: string }) =>
    req<SimulateInspectionResponse>('/track-inspection/simulate', { method: 'POST', body: JSON.stringify(payload || {}) }),
  getTrackDefects: (status?: string) =>
    req<TrackDefect[]>(status ? `/track-defects?status=${status}` : '/track-defects'),
  getTrackDefect: (id: string) =>
    req<TrackDefect>(`/track-defects/${id}`),
  getTrackDefectLocation: (id: string) =>
    req<LocalizationResult>(`/track-defects/${id}/location`),
  getTrackDefectAffectedTrains: (id: string) =>
    req<AffectedTrainRisk[]>(`/track-defects/${id}/affected-trains`),
  feedDefectToMaintenance: (id: string) =>
    req<{
      status: string
      task_id: string
      priority_score: number
      optimizer_engine?: string
      optimizer_status?: string
      scheduled_entry?: any
      total_scheduled?: number
      message: string
      schedule?: any[]
    }>(`/track-defects/${id}/feed-to-maintenance`, { method: 'POST' }),
  triggerDefectEmergency: (id: string) =>
    req<{ status: string; alert_id: string; defect_id: string; actions_executed: string[]; message: string }>(`/track-defects/${id}/trigger-emergency`, { method: 'POST' }),
  getCorridorGeometry: () =>
    req<CorridorGeometryResponse>('/track-inspection/corridor-geometry'),

  // AI Wildlife Track Safety & Train Safety Alert
  simulateWildlifeCrossing: (payload?: { scenario_id?: string; custom_params?: any }) =>
    req<SimulateWildlifeResponse>('/wildlife/simulate', { method: 'POST', body: JSON.stringify(payload || {}) }),
  getWildlifeDetections: (status?: string) =>
    req<WildlifeDetection[]>(status ? `/wildlife/detections?status=${status}` : '/wildlife/detections'),
  getWildlifeDetection: (id: string) =>
    req<WildlifeDetection>(`/wildlife/detections/${id}`),
  getWildlifeHotspots: () =>
    req<WildlifeHotspot[]>('/wildlife/hotspots'),
  getWildlifeRiskScore: (chainage_km?: number, time_of_day?: string) => {
    const params = new URLSearchParams()
    if (chainage_km !== undefined) params.append('chainage_km', chainage_km.toString())
    if (time_of_day) params.append('time_of_day', time_of_day)
    return req<WildlifeRiskScoreResponse>(`/wildlife/risk-score?${params.toString()}`)
  },
  notifyDriverWildlife: (id: string) =>
    req<{ status: string; detection_id: string; message: string }>(`/wildlife/detections/${id}/notify-driver`, { method: 'POST' }),
  protectWildlifeCorridor: (id: string) =>
    req<{ status: string; alert_id: string; actions_executed: string[]; message: string }>(`/wildlife/detections/${id}/protect-corridor`, { method: 'POST' }),

  // Advanced Computing & AI Optimization Engine APIs
  getAdvancedRiskScore: (params: {
    asset_id?: string
    failure_prob_30d?: number
    asset_criticality?: number
    consequence_severity?: number
    traffic_exposure?: number
    degradation_rate?: number
    historical_recurrence?: number
    environmental_stress?: number
    operational_importance?: number
  }) => req<AdvancedRiskScoreResponse>('/risk/score', { method: 'POST', body: JSON.stringify(params) }),

  predictAssetFailure: (params: {
    asset_id: string
    age_days?: number
    mgt_accumulated?: number
    gradient_ratio?: number
    rainfall_mm_48h?: number
    curvature_degrees?: number
    evidence?: any[]
  }) => req<RiskPredictResponse>('/risk/predict', { method: 'POST', body: JSON.stringify(params) }),

  generateParetoPlans: (time_limit_s = 12.0) =>
    req<ParetoPlansResponse>('/optimization/generate', { method: 'POST', body: JSON.stringify({ time_limit_s }) }),

  compareParetoPlans: () =>
    req<PlanComparisonResponse>('/optimization/compare', { method: 'POST' }),

  evaluateRobustness: (params: { plan_id: string; overrun_minutes?: number; train_delay_minutes?: number; has_emergency_insertion?: boolean }) =>
    req<RobustnessEvaluationResponse>('/optimization/robust', { method: 'POST', body: JSON.stringify(params) }),

  runMonteCarloSimulation: (params: { plan_id: string; iterations?: number; weather_severity?: number; crew_experience_factor?: number }) =>
    req<MonteCarloSimulationResponse>('/simulation/run', { method: 'POST', body: JSON.stringify(params) }),

  runWhatIfAdvanced: (params: { weather_severity?: number; emergency_interruption?: boolean; unplanned_freight_railstreams?: number; speed_restriction_kmh?: number }) =>
    req<WhatIfAdvancedResponse>('/what-if/run', { method: 'POST', body: JSON.stringify(params) }),

  getAssetDecisionTrace: (asset_id = 'AST-TRK-74.2') =>
    req<DecisionTraceResponse>(`/asset/${asset_id}/decision-trace`),

  getAssetRiskHistory: (asset_id = 'AST-TRK-74.2') =>
    req<{ asset_id: string; observations: any[] }>(`/asset/${asset_id}/risk-history`),

  getPlannedVsActualLogs: () =>
    req<PlannedVsActualHistoryResponse>('/maintenance/planned-vs-actual'),

  recordPlannedVsActual: (params: {
    task_id: string
    asset_id: string
    task_type: string
    planned_duration_min: number
    actual_duration_min: number
    pre_maintenance_risk: number
    post_maintenance_risk: number
    delay_cause?: string
    notes?: string
  }) => req<any>('/maintenance/planned-vs-actual/record', { method: 'POST', body: JSON.stringify(params) }),

  getOptimizationBenchmarks: () =>
    req<BenchmarkSuiteResponse>('/optimization/benchmark'),

  recordHumanDecision: (params: {
    recommendation_id: string
    task_id: string
    decision: string
    officer_role: string
    reason: string
    officer_name?: string
  }) => req<any>('/human-decision', { method: 'POST', body: JSON.stringify(params) }),

  getHumanDecisionHistory: () =>
    req<any[]>('/human-decision/history'),

  // Live Incident Geo-Location & Multi-Track Identification
  getLiveIncident: () =>
    req<LiveIncident>('/incidents/live'),
  simulateLiveIncident: (payload?: { scenario_id?: string; latitude?: number; longitude?: number; incident_type?: string; track_number?: string; severity?: string }) =>
    req<LiveIncident>('/incidents/simulate', { method: 'POST', body: JSON.stringify(payload || {}) }),
  updateIncidentLocation: (incident_id: string, latitude: number, longitude: number) =>
    req<LiveIncident>('/incidents/update-location', { method: 'POST', body: JSON.stringify({ incident_id, latitude, longitude }) }),
  dispatchIncidentAlert: (incident_id: string, operator_notes?: string) =>
    req<IncidentAlertDispatchResult>('/incidents/dispatch-alert', { method: 'POST', body: JSON.stringify({ incident_id, operator_notes }) }),
  getIncidentScenarios: () =>
    req<{ scenarios: LiveIncidentScenario[]; incident_types: any[] }>('/incidents/scenarios'),
  getMultiTrackGeometry: () =>
    req<MultiTrackGeometry>('/corridor/multi-tracks'),

  // Multi-Sensor AI Infrastructure Incident Detection & Sensor Fusion
  getSensorAdapters: () =>
    req<SensorAdapterInfo[]>('/sensor-fusion/sensors'),
  ingestSensorObservation: (data: {
    sensor_id: string
    sensor_type: string
    latitude: number
    longitude: number
    data?: Record<string, any>
    confidence?: number
    status?: string
    mode?: string
  }) =>
    req<SensorObservation>('/sensor-fusion/ingest', { method: 'POST', body: JSON.stringify(data) }),
  getSensorObservations: (limit = 50) =>
    req<SensorObservation[]>(`/sensor-fusion/observations?limit=${limit}`),
  simulateSensorFusionScenario: (scenario_id: string) =>
    req<LiveIncident>('/sensor-fusion/simulate-scenario', { method: 'POST', body: JSON.stringify({ scenario_id }) }),
  getSensorIncidentTypes: () =>
    req<{ incident_types: Record<string, IncidentSensorMappingItem>; scenarios: MultiSensorScenario[] }>('/sensor-fusion/incident-types'),

  // SIH 2026 Targeted Upgrade: Railway Network & Opportunity Mining APIs
  getNetworkCascadeRisk: (params?: { asset_km?: number; severity?: string; weather_severity?: number }) => {
    const q = new URLSearchParams()
    if (params?.asset_km !== undefined) q.append('asset_km', params.asset_km.toString())
    if (params?.severity) q.append('severity', params.severity)
    if (params?.weather_severity !== undefined) q.append('weather_severity', params.weather_severity.toString())
    return req<NetworkCascadeRiskResponse>(`/network/cascade-risk?${q.toString()}`)
  },

  getMaintenanceOpportunities: (params?: { weather_rain_mm?: number }) => {
    const q = new URLSearchParams()
    if (params?.weather_rain_mm !== undefined) q.append('weather_rain_mm', params.weather_rain_mm.toString())
    return req<MaintenanceOpportunitiesResponse>(`/maintenance/opportunities?${q.toString()}`)
  },

  evaluateFeasibilityGate: (params: {
    task_id: string
    block_id: string
    safety_buffer_min?: number
    weather_severity?: number
    ohe_isolated?: boolean
  }) => req<BlockFeasibilityGateResponse>('/optimization/feasibility-gate', { method: 'POST', body: JSON.stringify(params) }),

  getDecisionTriad: (taskId: string, postponeDays = 14) =>
    req<DecisionTriadResponse>(`/maintenance/decision-triad/${taskId}?postpone_days=${postponeDays}`),

  getWhyThisBlock: (taskId: string, blockId: string, planKey = 'PLAN_B') => {
    const q = new URLSearchParams({ task_id: taskId, block_id: blockId, plan_key: planKey })
    return req<WhyThisBlockResponse>(`/optimization/why-block?${q.toString()}`)
  },
}

export interface TrackBlockWhatIfResponse {
  simulation_type: string
  zone: string
  track_id: string
  requested_duration_min: number
  window_start: string
  window_end: string
  impact_level: 'MINIMAL' | 'MODERATE' | 'HIGH'
  total_estimated_delay_min: number
  affected_trains_count: number
  affected_trains: {
    train_id: string
    train_name: string
    train_type: string
    priority: number
    scheduled_arrival: string
    scheduled_departure: string
    estimated_delay_minutes: number
    conflict_severity: string
    recommended_action: string
  }[]
  maintenance_benefit: {
    eligible_tasks_count: number
    total_duration_utilized_min: number
    utilization_pct: number
    tasks: {
      task_id: string
      asset_id: string
      department: string
      task_type: string
      required_duration: number
      priority_score: number
      criticality: number
    }[]
  }
  alternative_windows: {
    block_id: string
    date: string
    start_time: string
    end_time: string
    duration: number
    train_conflicts: number
    feasibility_score: number
  }[]
  recommended_alternative?: {
    block_id: string
    start_time: string
    end_time: string
    duration: number
  }
  ai_recommendation: string
  disclaimer: string
}

export interface TrainDelayReplanResponse {
  status: 'NO_DISRUPTION' | 'REPLAN_REQUIRED'
  delayed_train_id: string
  delayed_train_name: string
  delay_minutes: number
  revised_train_arrival?: string
  revised_train_departure?: string
  message?: string
  affected_blocks_count: number
  affected_schedule_entries?: any[]
  affected_tasks?: any[]
  ranked_alternatives?: {
    plan_id: string
    strategy: string
    title: string
    new_start_time: string
    new_end_time: string
    tasks_preserved_count: number
    train_conflict_score: number
    passenger_impact: string
    safety_clearance: string
    score: number
    recommendation_rank: number
    explanation: string[]
  }[]
  recommended_plan?: any
  requires_human_approval: boolean
  approval_role_required?: string
  disclaimer: string
}

export interface BlockApprovalRecord {
  approval_id: string
  block_id: string
  task_count: number
  departments: string
  approved_by: string
  role: string
  timestamp: string
  approval_status: string
  safety_conditions: string
  notes: string
}

export interface CVInspectionRecord {
  inspection_id: string
  asset_id: string
  asset_type: string
  inspection_type: string
  location_km: number
  defect_detected: string
  severity: string
  confidence: number
  image_url: string
  timestamp: string
  verification_status: string
  requires_human_approval: number
}

export interface IoTSensorRecord {
  sensor_id: string
  asset_id: string
  sensor_type: string
  location_km: number
  value: number
  unit: string
  normal_range_min: number
  normal_range_max: number
  anomaly_detected: number
  status: string
  timestamp: string
}

export interface CopilotQueryResponse {
  intent: string
  title: string
  summary: string
  findings: string[]
  data?: any
  decision_factors: string[]
  recommended_action: string
  confidence: string
  disclaimer: string
}

export interface DeviceRecord {
  id: string
  user_id?: string
  device_name: string
  fcm_token?: string
  fcm_token_masked?: string
  role: string
  station: string
  is_active: number
  online?: boolean
  created_at: string
  updated_at: string
  last_seen: string
}

export interface FCMStatusResponse {
  configured: boolean
  status: 'CONNECTED' | 'NOT CONFIGURED'
  project_id?: string | null
  error?: string | null
  registered_devices: number
  active_devices: number
  last_notification_time?: string
  last_status?: string
}

export interface EmergencyTriggerRequest {
  event_type: string
  severity: string
  location: string
  description: string
  affected_trains?: string[]
  requires_confirmation?: boolean
  station?: string
  route?: string
  latitude?: number
  longitude?: number
  is_demo?: boolean
}

export interface EmergencyTriggerResponse {
  success: boolean
  alert_id: string
  fcm_configured: boolean
  recipients_targeted: number
  notifications_sent: number
  failed: number
  devices?: Array<{ id: string; name: string; role: string; station: string }>
  results?: any[]
}

export interface NotificationHistoryItem {
  alert_id: string
  time: string
  severity: string
  location: string
  recipients_count: number
  sent_count: number
  failed_count: number
  acknowledged_count: number
  alert_status: string
  title?: string
  message?: string
}

// ---------------------------------------------------------------------
// AI TRACK DEFECT DETECTION & GEO-SPATIAL LOCALIZATION TYPES
// ---------------------------------------------------------------------
export interface AffectedTrainRisk {
  train_number: string
  train_name: string
  train_type: string
  distance_km: number
  eta_minutes: number
  risk_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  current_status: string
  action_required: string
  passengers_estimated?: number
}

export interface LocalizationResult {
  gps_position: {
    latitude: number
    longitude: number
    source: string
  }
  railway_mapped_location: {
    corridor: string
    section: string
    track_id: string
    track_number: string
    track_classification: string
    chainage_km: number
    chainage_formatted: string
    projected_latitude: number
    projected_longitude: number
    offset_from_centerline_meters: number
    localization_status: 'EXACT_MAPPED' | 'ESTIMATED_OPERATOR_CONFIRMATION_REQUIRED' | 'CORRIDOR_PROXIMITY_ESTIMATE'
    localization_label: string
    accuracy_detail: string
  }
  nearest_station: {
    station_code: string
    station_name: string
    station_km: number
    distance_km: number
    description: string
    coordinates: { lat: number; lng: number }
    division: string
  }
  nearest_asset: {
    asset_id: string
    asset_name: string
    asset_type: string
    distance_m: number
    section: string
    department: string
    condition: string
    risk_score: number
  }
}

export interface TrackDefect {
  id: string
  timestamp: string
  defect_type: string
  title?: string
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  confidence: number
  latitude: number
  longitude: number
  corridor: string
  section: string
  track_id: string
  track_number: string
  chainage_km: number
  asset_id: string
  asset_type: string
  nearest_station: string
  distance_to_asset_m: number
  status: 'OPEN' | 'PROTECTED' | 'SCHEDULED' | 'RESOLVED'
  source: string
  affected_trains?: AffectedTrainRisk[]
  raw_sensor_data?: any
  localization_status: string
  created_at: string
  scheduled_entry?: any
}

export interface SimulateInspectionResponse {
  status: string
  defect: TrackDefect
  localization: LocalizationResult
  trains_at_risk: AffectedTrainRisk[]
  maintenance_priority: {
    priority_score: number
    priority_breakdown: Record<string, number>
    priority_reasons: string[]
    suggested_block_duration_minutes: number
  }
  recommended_action: string
  safety_bubble_preview: {
    required: boolean
    bubble_radius_meters: number
    signal_aspect: string
    status: string
  }
  official_motto: string
}

export interface CorridorGeometryResponse {
  corridor: string
  waypoints: Array<{
    km: number
    lat: number
    lon: number
    stn: string
    name: string
    tracks: string
    type: string
  }>
  stations: InfrastructureStation[]
  tracks: InfrastructureTrack[]
  tunnels: InfrastructureTunnel[]
  bridges: InfrastructureBridge[]
}

export interface WildlifeDetection {
  id: string
  timestamp: string
  animal_type: string
  direction_of_movement: string
  risk_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  confidence: number
  latitude: number
  longitude: number
  corridor: string
  section: string
  track_id: string
  track_number: string
  chainage_km: number
  nearest_station: string
  approaching_train: string
  train_distance_km: number
  train_speed_kmh: number
  time_to_reach_min: number
  driver_alert_status: 'LOCO_ALERT_SENT' | 'LOCO_ALERT_CONFIRMED' | 'PENDING'
  speed_advisory: string
  warning_zone: 'CRITICAL' | 'HIGH_RISK' | 'MONITORING'
  source: string
  status: 'ACTIVE' | 'ALERTED' | 'CORRIDOR_PROTECTED' | 'CLEARED'
  created_at: string
}

export interface WildlifeHotspot {
  hotspot_id: string
  name: string
  corridor: string
  section: string
  start_km: number
  end_km: number
  primary_wildlife: string
  historical_sightings_count: number
  seasonal_risk_index: number
  recommended_speed_limit: number
  description: string
}

export interface WildlifeRiskScoreResponse {
  wildlife_risk_score: number
  classification: string
  nearest_hotspot: WildlifeHotspot | null
  distance_to_hotspot_km: number
  time_band: string
  mitigation_features: string[]
}

export interface SimulateWildlifeResponse {
  status: string
  detection: WildlifeDetection
  localization: LocalizationResult
  driver_alert: {
    alert_id: string
    title: string
    approaching_train: string
    train_distance_km: number
    train_speed_kmh: number
    eta_minutes: number
    animal_detected: string
    track_number: string
    chainage_km: number
    nearest_station: string
    risk_level: string
    urgency: string
    telemetry_action: string
    crew_instructions: string[]
    timestamp: string
  }
  intelligent_speed_advisory: {
    advisory_type: string
    recommended_max_speed_kmh: number
    current_train_speed_kmh: number
    speed_reduction_delta_kmh: number
    advisory_text: string
    zone_limits: string
    crew_instructions: string[]
  }
  early_warning_zone: {
    current_zone: string
    critical_radius_m: number
    high_risk_radius_m: number
    monitoring_radius_m: number
    affected_track: string
  }
  hotspot_intelligence: WildlifeRiskScoreResponse
  four_pillars_architecture: {
    pillar_1: string
    pillar_2: string
    pillar_3: string
    pillar_4: string
    umbrella: string
  }
  official_motto: string
}

// =====================================================================
// ADVANCED COMPUTING & AI OPTIMIZATION INTERFACES
// =====================================================================

export interface AdvancedRiskScoreResponse {
  asset_id: string
  risk_score: number
  composite_risk_score: number
  risk_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  raw_components: {
    failure_probability: number
    asset_criticality: number
    traffic_exposure: number
    degradation_rate: number
    historical_recurrence: number
    environmental_stress: number
  }
  contributors_breakdown_pct: {
    failure_probability: number
    asset_criticality: number
    traffic_exposure: number
    degradation_rate: number
    historical_recurrence: number
    environmental_exposure: number
  }
  explainability_summary: string
}

export interface RiskPredictResponse {
  asset_id: string
  failure_probabilities: {
    failure_probability_7d: number
    failure_probability_30d: number
    failure_probability_90d: number
    failure_probability_7d_pct: number
    failure_probability_30d_pct: number
    failure_probability_90d_pct: number
    trend: string
    model_version: string
  }
  bayesian_update: {
    prior_probability: number
    posterior_probability: number
    delta_pct_points?: number
    total_likelihood_ratio?: number
    confidence: string
    evidence?: any[]
  }
  timestamp: string
}

export interface ParetoPlanItem {
  plan_id: string
  name: string
  objective_focus: string
  is_recommended: boolean
  pareto_rank: number
  scheduled_tasks_count: number
  bundled_tasks_count: number
  blocks_utilized_count: number
  risk_reduction_pct: number
  asset_availability_gain_pct: number
  train_delay_min: number
  robustness_score: number
  residual_risk_score?: number
  p95_delay_min?: number
  resilience_rating?: string
  schedule: Array<{
    task_id: string
    asset_id: string
    task_name: string
    department: string
    zone: string
    location: string
    risk_score: number
    block_id: string
    block_date: string
    block_start: string
    block_end: string
    block_duration_min: number
    train_impact_score: number
    justification: string
  }>
}

export interface ParetoPlansResponse {
  status: string
  generated_at: string
  plans: {
    PLAN_A: ParetoPlanItem
    PLAN_B: ParetoPlanItem
    PLAN_C: ParetoPlanItem
  }
  comparison: {
    recommended_plan: string
    pareto_summary: Record<string, {
      risk_reduction_pct: number
      train_delay_min: number
      asset_availability_gain_pct: number
      robustness_score: number
      bundled_tasks_count: number
    }>
    tradeoff_notes: string
  }
  selected_plan: string
}

export interface PlanComparisonResponse {
  generated_at: string
  recommended_plan: string
  comparison: {
    recommended_plan: string
    pareto_summary: Record<string, any>
    tradeoff_notes: string
  }
  plans: Record<string, {
    plan_id: string
    name: string
    objective_focus: string
    risk_reduction_pct: number
    train_delay_min: number
    asset_availability_gain_pct: number
    robustness_score: number
    bundled_tasks_count: number
    scheduled_tasks_count: number
  }>
}

export interface RobustnessEvaluationResponse {
  plan_id: string
  plan_name: string
  robustness_score: number
  resilience_rating: 'ROBUST' | 'MODERATE' | 'FRAGILE'
  simulation_parameters: {
    overrun_tested_min: number
    train_delay_tested_min: number
    emergency_insertion_tested: boolean
  }
  metrics: {
    average_slack_per_block_min: number
    vulnerable_blocks_count: number
    cascade_train_delays_predicted: number
    emergency_possession_absorbable: boolean
    p95_delay_cushion_min: number
  }
  summary: string
  recommended_mitigation: string
}

export interface MonteCarloSimulationResponse {
  simulation_id: string
  plan_id: string
  iterations_completed: number
  parameters: {
    weather_severity_multiplier: number
    crew_experience_multiplier: number
    tasks_evaluated_count: number
  }
  delay_statistics_minutes: {
    expected_mean_delay: number
    median_p50_delay: number
    p75_delay: number
    p90_delay: number
    worst_case_p95_delay: number
    extreme_p99_delay: number
    standard_deviation: number
  }
  reliability_metrics: {
    block_overrun_probability_pct: number
    schedule_feasibility_pct: number
    confidence_interval_95: [number, number]
  }
  delay_distribution: Array<{
    range_label: string
    min_min: number
    max_min: number
    frequency: number
    percentage: number
  }>
  executive_summary: string
}

export interface WhatIfAdvancedResponse {
  scenario_parameters: {
    weather_severity: number
    emergency_interruption: boolean
    unplanned_freight_railstreams: number
    speed_restriction_kmh?: number | null
  }
  projected_asset_availability_index: number
  baseline_aai: number
  aai_delta_pts: number
  monte_carlo_metrics: {
    expected_mean_delay: number
    worst_case_p95_delay: number
  }
  recommended_action: string
}

export interface DecisionTraceStep {
  step_number: number
  title: string
  category: string
  timestamp: string
  summary: string
  formula?: string
  data: any
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING'
}

export interface DecisionTraceResponse {
  trace_id: string
  target_asset: string
  location: string
  total_steps: number
  generated_at: string
  composite_risk_initial: number
  composite_risk_final: number
  risk_mitigation_pct: number
  steps: DecisionTraceStep[]
}

export interface PlannedVsActualItem {
  log_id: number
  task_id: string
  asset_id: string
  planned_duration_min: number
  actual_duration_min: number
  error_pct: number
  delay_cause: string
  pre_risk: number
  post_risk: number
  effectiveness_flag: number
  timestamp: string
}

export interface PlannedVsActualHistoryResponse {
  total_executions_analyzed: number
  average_duration_prediction_error_pct: number
  effectiveness_anomalies_flagged: number
  calibration_factors_current: Record<string, number>
  recent_logs: PlannedVsActualItem[]
}

export interface BenchmarkScenarioItem {
  id: string
  name: string
  corridor: string
  description: string
  manual: {
    aai_pct: number
    train_delay_min: number
    risk_residual_pct: number
    possessions_count: number
    planning_time_min: number
  }
  railopt: {
    aai_pct: number
    train_delay_min: number
    risk_residual_pct: number
    possessions_count: number
    planning_time_sec: number
  }
}

export interface BenchmarkSuiteResponse {
  benchmark_timestamp: string
  total_scenarios_evaluated: number
  aggregate_summary: {
    average_aai: {
      manual_planning_pct: number
      railopt_ai_pct: number
      improvement_pts: number
    }
    train_delay_minutes: {
      manual_planning_total: number
      railopt_ai_total: number
      reduction_pct: number
    }
    safety_risk_residual: {
      manual_planning_pct: number
      railopt_ai_pct: number
      risk_mitigation_advantage_pts: number
    }
    possession_efficiency: {
      manual_possessions_total: number
      railopt_bundled_possessions_total: number
      uncoordinated_possessions_avoided_pct: number
    }
    speed_of_computation: {
      manual_planning_avg_time: string
      railopt_ai_avg_solve_time: string
    }
  }
  scenarios: BenchmarkScenarioItem[]
}

// ---------------------------------------------------------------------
// LIVE INCIDENT & MULTI-TRACK GEO-LOCATION INTERFACES
// ---------------------------------------------------------------------
export interface IncidentResponseDepartment {
  department: string
  action: string
  contact: string
  priority: string
  sla_minutes: number
  simulated_status: string
}

export interface LiveIncidentApproachingTrain {
  train_name: string
  distance_km: number
  eta_min: number
  current_speed_kmh: number
  risk_level: string
  recommended_driver_action: string
}

export interface LiveIncident {
  id: string
  scenario_id?: string
  incident_type: string
  incident_type_name: string
  category: string
  title: string
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  status: 'ACTIVE' | 'CONTAINED' | 'RESOLVED'
  is_blinking: boolean
  latitude: number
  longitude: number
  projected_latitude: number
  projected_longitude: number
  offset_meters: number
  corridor: string
  section: string
  chainage_km: number
  chainage_formatted: string
  track_id: string
  track_number: string
  track_direction: string
  track_classification: string
  nearest_station: string
  nearest_station_code: string
  nearest_station_km: number
  nearest_asset: string
  nearest_asset_id: string
  location_confidence: number
  track_confidence: number
  detection_confidence?: number
  confidence?: number
  fusion_summary?: string
  fusion_rationale?: string
  sensor_sources?: string[]
  contributing_observations?: SensorObservation[]
  mode?: string
  source: string
  detected_at: string
  updated_at: string
  description: string
  response_departments: IncidentResponseDepartment[]
  approaching_train: LiveIncidentApproachingTrain
}

export interface LiveIncidentScenario {
  scenario_id: string
  title: string
  incident_type: string
  category: string
  severity: string
  latitude: number
  longitude: number
  track_number: string
  track_id: string
  section: string
  chainage_km: number
  description: string
  approaching_train: string
  train_distance_km: number
  train_eta_min: number
}

export interface MultiTrackItem {
  track_id: string
  track_name: string
  direction: string
  color: string
  weight: number
  coordinates: [number, number][]
}

export interface MultiTrackGeometry {
  corridor: string
  tracks: MultiTrackItem[]
}

export interface IncidentAlertDispatchResult {
  status: string
  alert_mode: string
  incident_id: string
  title: string
  dispatched_at: string
  exact_location: string
  railway_chainage: string
  exact_track: string
  section: string
  nearest_station: string
  severity: string
  dispatches: Array<{
    target: string
    agency: string
    action_ordered: string
    status: string
    timestamp: string
    transport: string
  }>
}

// ---------------------------------------------------------------------
// MULTI-SENSOR SENSOR FUSION & ADAPTER INTERFACES
// ---------------------------------------------------------------------
export interface SensorAdapterInfo {
  sensor_id: string
  sensor_type: string
  hardware_model: string
  interface_protocol: string
  status: string
  mode: string
  default_latitude?: number
  default_longitude?: number
  last_seen?: string
}

export interface SensorObservation {
  observation_id: string
  sensor_id: string
  sensor_type: string
  hardware_model?: string
  timestamp: string
  latitude: number
  longitude: number
  data: Record<string, any>
  confidence: number
  status: string
  mode: string
}

export interface MultiSensorScenario {
  scenario_id: string
  title: string
  incident_type: string
  latitude: number
  longitude: number
  track_number: string
  sensors: string[]
  description: string
}

export interface IncidentSensorMappingItem {
  name: string
  category: string
  primary_sensors: string[]
  default_severity: string
  fusion_rationale: string
}

// ---------------------------------------------------------------------
// SIH 2026 TARGETED UPGRADE INTERFACES
// ---------------------------------------------------------------------
export interface NetworkCascadeRiskResponse {
  asset_km: number
  defect_severity: string
  weather_severity: number
  caution_order: {
    tsr_speed_kmh: number
    normal_speed_kmh: number
    zone: string
    active: boolean
  }
  primary_delay_impact: {
    trains_affected_count: number
    cumulative_primary_delay_min: number
    sample_trains: Array<{
      train_id: string
      name: string
      type: string
      normal_time_min: number
      tsr_time_min: number
      delay_min: number
    }>
  }
  cascade_propagation: {
    propagated_network_delay_min: number
    headway_knock_on_events: number
    affected_nodes: string[]
    propagation_summary: string
  }
  loop_siding_congestion: {
    congested_stations: Array<{
      station_id: string
      name: string
      loop_lines_total: number
      occupied_loops: number
      available_loops: number
      status: string
    }>
    ghat_bottleneck_warning: boolean
  }
  total_network_delay_min: number
  risk_classification: string
  provenance: string
}

export interface MaintenanceOpportunityCandidate {
  block_id: string
  date: string
  time_window: string
  duration_min: number
  train_impact_score: number
  train_conflicts: number
  opportunity_score: number
  score_breakdown: Record<string, number>
  bundled_tasks: Array<{
    task_id: string
    department: string
    task_type: string
    duration_min: number
    risk_score: number
    location: string
  }>
  department_coverage: string[]
  utilization_pct: number
  suitability: string
}

export interface MaintenanceOpportunitiesResponse {
  mined_opportunities_count: number
  weather_condition: {
    rainfall_mm: number
    weather_safe_for_ohe: boolean
  }
  high_priority_candidates: MaintenanceOpportunityCandidate[]
  coordination_benefit_summary: {
    independent_possession_hours: number
    coordinated_possession_hours: number
    track_possession_hours_saved: number
    efficiency_gain_pct: number
    disruption_reduction_pct: number
  }
  provenance: string
}

export interface BlockFeasibilityGateResponse {
  status: string
  block_id: string
  task_id: string
  duration_gate: {
    passed: boolean
    required_duration: number
    available_duration: number
    slack_minutes: number
  }
  safety_buffer_gate: {
    passed: boolean
    safety_buffer_min: number
    required_buffer_min: number
  }
  train_conflict_gate: {
    passed: boolean
    train_impact_score: number
    allowable_impact: number
    conflicting_trains_count: number
  }
  weather_gate: {
    passed: boolean
    weather_severity: number
    max_allowable: number
  }
  ohe_isolation_gate: {
    passed: boolean
    ohe_isolated: boolean
    power_shutdown_protocol_verified: boolean
  }
  overall_gate_passed: boolean
  advisory: string
}

export interface DecisionTriadScenario {
  action: 'DO_NOW' | 'DO_LATER' | 'DO_NOTHING'
  description: string
  asset_risk_score: number
  failure_probability_30d_pct: number
  train_delay_exposure_min: number
  network_impact: string
  asset_availability_index_pct: number
  possession_cost: string
  recommendation_rank: number
}

export interface DecisionTriadResponse {
  task_id: string
  asset_id: string
  location: string
  department: string
  current_state: {
    baseline_risk_score: number
    failure_probability_30d_pct: number
    overdue_days: number
  }
  scenarios: {
    do_now: DecisionTriadScenario
    do_later: DecisionTriadScenario
    do_nothing: DecisionTriadScenario
  }
  comparison_summary: {
    risk_mitigation_spread: number
    delay_savings_min: number
    aai_advantage_pts: number
  }
  recommended_choice: string
  justification: string
}

export interface WhyThisBlockResponse {
  task_id: string
  block_id: string
  plan_key: string
  why_this_asset: string
  why_this_task: string
  why_this_block: string
  why_this_time: string
  why_these_departments: string
  why_this_plan: string
  opportunity_utility_score: number
  safety_score: number
  feasibility_gate_cleared: boolean
}


