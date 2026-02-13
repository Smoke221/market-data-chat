import { useEffect } from 'react'
import { dashboardService } from '../services/api'
import { AppState, DashboardStats } from '../types'

interface DashboardViewProps {
  state: AppState
  setState: (state: AppState) => void
  showToast: (message: string, type: 'success' | 'error' | 'info') => void
  setLoading: (loading: boolean) => void
  setLoadingText: (text: string) => void
  switchView: (view: string) => void
}

export default function DashboardView({
  state,
  setState,
  showToast,
  setLoading,
  setLoadingText,
  switchView,
}: DashboardViewProps) {
  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async (forceRefresh = false) => {
    setLoading(true)
    setLoadingText('Loading dashboard data...')

    try {
      const response = await dashboardService.getStats(forceRefresh)
      const data: DashboardStats = response.data

      setState({
        ...state,
        dashboardData: data,
      })

      if (data.cached && data.lastUpdated) {
        showToast(`Loaded from cache (Last updated: ${data.lastUpdated})`, 'info')
      } else if (data.lastUpdated) {
        showToast(`Data refreshed (Updated: ${data.lastUpdated})`, 'success')
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error)
      showToast('Failed to load dashboard data', 'error')
    } finally {
      setLoading(false)
    }
  }

  const data = state.dashboardData as DashboardStats | null

  return (
    <div className="view">
      <div className="view-header">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of your Marketo instance</p>
        </div>
        <button className="btn-primary" onClick={() => loadDashboardData(true)}>
          🔄 Refresh Data
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'white' }}>
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-label">Static Lists</div>
            <div className="stat-value">{data?.listsCount || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #0891b2 0%, #06b6d4 100%)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'white' }}>
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
              <polyline points="17 6 23 6 23 12"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-label">Programs</div>
            <div className="stat-value">{data?.programsCount || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0e7490 100%)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'white' }}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-label">Smart Lists</div>
            <div className="stat-value">{data?.smartListsCount || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'white' }}>
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="16"></line>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-label">Inactive Lists</div>
            <div className="stat-value">{data?.inactiveListsCount || 0}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Quick Actions</h2>
        </div>
        <div className="quick-actions">
          <button className="action-btn" onClick={() => switchView('usage')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
              <polyline points="17 6 23 6 23 12"></polyline>
            </svg>
            Check API Usage
          </button>
          <button className="action-btn" onClick={() => switchView('field-health')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            Analyze Fields
          </button>
          <button className="action-btn" onClick={() => switchView('data-dictionary')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
            </svg>
            Data Dictionary
          </button>
        </div>
      </div>
    </div>
  )
}
