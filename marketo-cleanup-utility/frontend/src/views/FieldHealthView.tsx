import { useEffect, useState } from 'react'
import { fieldHealthService } from '../services/api'
import { AppState, FieldHealthData } from '../types'

interface FieldHealthViewProps {
  state: AppState
  setState: (state: AppState) => void
  showToast: (message: string, type: 'success' | 'error' | 'info') => void
  setLoading: (loading: boolean) => void
  setLoadingText: (text: string) => void
}

type SortDirection = 'asc' | 'desc'

export default function FieldHealthView({
  state,
  setState,
  showToast,
  setLoading,
  setLoadingText,
}: FieldHealthViewProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'name' | 'population'>('population')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  useEffect(() => {
    analyzeFieldHealth()
  }, [])

  const analyzeFieldHealth = async (forceRefresh = false) => {
    setLoading(true)
    setLoadingText('Analyzing field health... This may take a moment.')

    try {
      const response = await fieldHealthService.analyze(100, forceRefresh)
      const data: FieldHealthData = response.data

      setState({
        ...state,
        fieldHealthData: data,
      })

      const message = data.cached && data.lastUpdated
        ? `Field analysis from cache (Last updated: ${data.lastUpdated})`
        : data.lastUpdated
        ? `Field analysis complete (Updated: ${data.lastUpdated})`
        : 'Field analysis complete'
      showToast(message, 'success')
    } catch (error) {
      console.error('Field health error:', error)
      showToast('Failed to analyze field health', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSort = (column: 'name' | 'population') => {
    if (sortBy === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortDirection('asc')
    }
  }

  const data = state.fieldHealthData as FieldHealthData | null
  let filteredFields = data?.fields.filter(f =>
    f.fieldName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.apiName.toLowerCase().includes(searchQuery.toLowerCase())
  ) || []

  // Apply sorting
  filteredFields = [...filteredFields].sort((a, b) => {
    let compareValue = 0
    if (sortBy === 'name') {
      compareValue = a.fieldName.localeCompare(b.fieldName)
    } else {
      compareValue = a.populationRate - b.populationRate
    }
    return sortDirection === 'asc' ? compareValue : -compareValue
  })

  const getStatusBadge = (field: any) => {
    if (field.isEmpty) return { text: 'Empty', color: 'var(--danger)' }
    if (field.populationRate < 10) return { text: 'Underutilized', color: 'var(--warning)' }
    if (field.populationRate > 80) return { text: 'Healthy', color: 'var(--success)' }
    return { text: 'Moderate', color: 'var(--text-secondary)' }
  }

  const getSortIcon = (column: 'name' | 'population') => {
    if (sortBy !== column) return '↕'
    return sortDirection === 'asc' ? '↑' : '↓'
  }

  return (
    <div className="view">
      <div className="view-header">
        <div>
          <h1>Field Health Analyzer</h1>
          <p>Identify unused and underutilized fields to optimize your instance</p>
        </div>
        <button className="btn-primary" onClick={() => analyzeFieldHealth(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36 9 9 0 010 12.72 9 9 0 01-14.85-3.36"/>
          </svg>
          Run Analysis
        </button>
      </div>

      {data && (
        <>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <div className="card">
              <div className="stat-label">Total Fields</div>
              <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '8px' }}>
                {data.totalFields}
              </div>
            </div>
            <div className="card">
              <div className="stat-label">Analyzed Leads</div>
              <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '8px' }}>
                {data.analyzedLeads}
              </div>
            </div>
            <div className="card">
              <div className="stat-label">Empty Fields</div>
              <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--danger)', marginTop: '8px' }}>
                {data.emptyFields.length}
              </div>
            </div>
            <div className="card">
              <div className="stat-label">Underutilized</div>
              <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--warning)', marginTop: '8px' }}>
                {data.underutilizedFields.length}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Field Analysis</h3>
              <input
                type="text"
                className="search-input"
                placeholder="Search fields..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ maxWidth: '300px' }}
              />
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Field Name</th>
                    <th>API Name</th>
                    <th>Type</th>
                    <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSort('population')}>
                      Population Rate {getSortIcon('population')}
                    </th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFields.map((field, idx) => {
                    const status = getStatusBadge(field)
                    return (
                      <tr key={idx}>
                        <td>{field.fieldName}</td>
                        <td><code>{field.apiName}</code></td>
                        <td>{field.dataType}</td>
                        <td>
                          <div>{field.populationRate.toFixed(1)}%</div>
                          <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden', marginTop: '4px' }}>
                            <div style={{ height: '100%', background: 'var(--primary-gradient)', width: `${field.populationRate}%` }}></div>
                          </div>
                        </td>
                        <td><span className="badge" style={{ background: `${status.color}20`, color: status.color }}>{status.text}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
