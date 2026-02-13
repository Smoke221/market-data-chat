export interface AppState {
  authenticated: boolean
  currentView: string
  dashboardData: any
  usageData: any
  fieldHealthData: any
}

export interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

export interface DashboardStats {
  listsCount: number
  programsCount: number
  smartListsCount: number
  inactiveListsCount: number
  lists: any[]
  programs: any[]
  smartLists: any[]
  inactiveLists: any[]
  emptyListsCount: number
  emptyLists: any[]
  cached: boolean
  lastUpdated: string
}

export interface UsageData {
  total: number
  used: number
  remaining: number
  percentage: number
  errors: number
  lastReset: string
  cached: boolean
  lastUpdated: string
}

export interface FieldHealthData {
  totalFields: number
  analyzedLeads: number
  fields: any[]
  emptyFields: string[]
  underutilizedFields: string[]
  cached: boolean
  lastUpdated: string
}
