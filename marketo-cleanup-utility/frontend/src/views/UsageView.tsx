import { useEffect } from 'react'
import { usageService } from '../services/api'
import { AppState, UsageData } from '../types'

interface UsageViewProps {
  state: AppState
  setState: (state: AppState) => void
  showToast: (message: string, type: 'success' | 'error' | 'info') => void
  setLoading: (loading: boolean) => void
  setLoadingText: (text: string) => void
}

export default function UsageView({
  state,
  setState,
  showToast,
  setLoading,
  setLoadingText,
}: UsageViewProps) {
  useEffect(() => {
    loadUsageData()
  }, [])

  const loadUsageData = async (forceRefresh = false) => {
    setLoading(true)
    setLoadingText('Fetching API usage data...')

    try {
      const response = await usageService.getUsage(forceRefresh)
      const data: UsageData = response.data

      setState({
        ...state,
        usageData: data,
      })

      const message = data.cached && data.lastUpdated
        ? `Usage data from cache (Last updated: ${data.lastUpdated})`
        : data.lastUpdated
        ? `Usage data refreshed (Updated: ${data.lastUpdated})`
        : 'Usage data updated'
      showToast(message, 'success')
    } catch (error) {
      console.error('Failed to load usage:', error)
      showToast('Failed to load API usage data', 'error')
    } finally {
      setLoading(false)
    }
  }

  const data = state.usageData as UsageData | null

  const getStatusBadge = () => {
    if (!data) return { text: 'Unknown', color: 'var(--text-secondary)' }
    if (data.percentage < 70) return { text: 'Healthy', color: 'var(--success)' }
    if (data.percentage < 90) return { text: 'Warning', color: 'var(--warning)' }
    return { text: 'Critical', color: 'var(--danger)' }
  }

  const status = getStatusBadge()

  return (
    <div className="view">
      <div className="view-header">
        <div>
          <h1>API Usage Monitor</h1>
          <p>Track your daily API consumption and avoid hitting limits</p>
        </div>
        <button className="btn-primary" onClick={() => loadUsageData(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36 9 9 0 010 12.72 9 9 0 01-14.85-3.36"/>
          </svg>
          Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '24px' }}>Daily API Limit</h3>
          <div style={{ textAlign: 'center' }}>
            <svg viewBox="0 0 200 200" style={{ width: '200px', height: '200px', margin: '0 auto 32px' }}>
              <circle cx="100" cy="100" r="85" fill="none" stroke="var(--bg-tertiary)" strokeWidth="12" />
              <circle
                cx="100"
                cy="100"
                r="85"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="534"
                strokeDashoffset={534 - (data?.percentage || 0) * 5.34}
                style={{ transform: 'rotate(-90deg)', transformOrigin: '100px 100px', transition: 'stroke-dashoffset 1s ease-in-out' }}
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#667eea" />
                  <stop offset="100%" stopColor="#764ba2" />
                </linearGradient>
              </defs>
              <text x="100" y="100" textAnchor="middle" dy="0.3em" style={{ fontSize: '36px', fontWeight: '800', fill: 'var(--primary)' }}>
                {data?.percentage.toFixed(1)}%
              </text>
            </svg>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600', marginBottom: '4px' }}>Used</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>{data?.used.toLocaleString()}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600', marginBottom: '4px' }}>Remaining</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>{data?.remaining.toLocaleString()}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600', marginBottom: '4px' }}>Total</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>{data?.total.toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Usage Details</h3>
          </div>
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontWeight: '500', color: 'var(--text-secondary)' }}>Errors Today</span>
              <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{data?.errors}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontWeight: '500', color: 'var(--text-secondary)' }}>Resets At</span>
              <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{data?.lastReset ? new Date(data.lastReset).toLocaleString() : '--'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0' }}>
              <span style={{ fontWeight: '500', color: 'var(--text-secondary)' }}>Status</span>
              <span className="badge" style={{ background: `${status.color}20`, color: status.color }}>{status.text}</span>
            </div>
          </div>

          <div className="alert alert-info">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div>
              <strong>Pro Tip:</strong> Marketo's default limit is 50,000 API calls per day. Monitor this closely to avoid service interruptions.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
