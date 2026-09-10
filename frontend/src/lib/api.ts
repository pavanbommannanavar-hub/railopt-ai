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
}
