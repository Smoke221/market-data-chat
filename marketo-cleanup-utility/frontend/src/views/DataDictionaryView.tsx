import { useState } from 'react'
import { dataDictionaryService } from '../services/api'

interface DataDictionaryViewProps {
  showToast: (message: string, type: 'success' | 'error' | 'info') => void
  setLoading: (loading: boolean) => void
  setLoadingText: (text: string) => void
}

interface DictItem {
  type: 'lead-fields' | 'activity-types' | 'custom-objects'
  label: string
  filename: string
  description: string
  countKey: string
}

// Helper function to convert data to CSV
const convertToCSV = (data: any[], headers: string[]): string => {
  const csvHeaders = headers.join(',')
  const csvRows = data.map(row => {
    return headers.map(header => {
      const value = row[header]
      // Escape quotes and wrap in quotes if contains comma
      if (value === null || value === undefined) return ''
      const stringValue = String(value)
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`
      }
      return stringValue
    }).join(',')
  })
  return [csvHeaders, ...csvRows].join('\n')
}

// Helper function to download CSV
const downloadCSV = (csvContent: string, filename: string) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export default function DataDictionaryView({
  showToast,
  setLoading,
  setLoadingText,
}: DataDictionaryViewProps) {
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [statuses, setStatuses] = useState<Record<string, string>>({})
  const [previews, setPreviews] = useState<Record<string, any[]>>({})
  const [expandedPreview, setExpandedPreview] = useState<string | null>(null)

  const items: DictItem[] = [
    {
      type: 'lead-fields',
      label: 'Lead Fields',
      filename: 'marketo-lead-fields',
      description: 'Complete schema of all lead fields including custom fields, data types, and REST API names.',
      countKey: 'lead-fields-count',
    },
    {
      type: 'activity-types',
      label: 'Activity Types',
      filename: 'marketo-activity-types',
      description: 'All available activity types with IDs, names, descriptions, and primary attributes.',
      countKey: 'activity-types-count',
    },
    {
      type: 'custom-objects',
      label: 'Custom Objects',
      filename: 'marketo-custom-objects',
      description: 'List of all custom objects in your instance with their API names and relationships.',
      countKey: 'custom-objects-count',
    },
  ]

  const loadPreview = async (type: DictItem['type']) => {
    if (previews[type]) {
      setExpandedPreview(expandedPreview === type ? null : type)
      return
    }

    const endpoints: Record<DictItem['type'], () => any> = {
      'lead-fields': () => dataDictionaryService.getLeadFields(),
      'activity-types': () => dataDictionaryService.getActivityTypes(),
      'custom-objects': () => dataDictionaryService.getCustomObjects(),
    }

    try {
      setLoading(true)
      setLoadingText(`Loading ${type} preview...`)

      const response = await endpoints[type]()
      const result = response.data

      let previewData: any[] = []
      if (type === 'lead-fields' && result.data && result.data[0]?.fields) {
        previewData = result.data[0].fields.slice(0, 5)
        setCounts(prev => ({ ...prev, [type]: result.data[0].fields.length }))
      } else if (result.data) {
        previewData = Array.isArray(result.data) ? result.data.slice(0, 5) : [result.data].slice(0, 5)
        setCounts(prev => ({ ...prev, [type]: Array.isArray(result.data) ? result.data.length : 1 }))
      }

      setPreviews(prev => ({ ...prev, [type]: previewData }))
      setExpandedPreview(type)
    } catch (error: any) {
      console.error('Preview error:', error)
      showToast('Failed to load preview', 'error')
    } finally {
      setLoading(false)
    }
  }

  const downloadDataDictionary = async (type: DictItem['type'], format: 'json' | 'csv') => {
    const endpoints: Record<DictItem['type'], () => any> = {
      'lead-fields': () => dataDictionaryService.getLeadFields(),
      'activity-types': () => dataDictionaryService.getActivityTypes(),
      'custom-objects': () => dataDictionaryService.getCustomObjects(),
    }

    const filenames: Record<DictItem['type'], string> = {
      'lead-fields': 'marketo-lead-fields',
      'activity-types': 'marketo-activity-types',
      'custom-objects': 'marketo-custom-objects',
    }

    setStatuses(prev => ({ ...prev, [type]: `Downloading as ${format.toUpperCase()}...` }))

    try {
      setLoading(true)
      setLoadingText(`Downloading ${type} as ${format.toUpperCase()}...`)

      const response = await endpoints[type]()
      const result = response.data

      if (format === 'json') {
        // JSON download
        const dataStr = JSON.stringify(result.data, null, 2)
        const dataBlob = new Blob([dataStr], { type: 'application/json' })
        const url = URL.createObjectURL(dataBlob)

        const link = document.createElement('a')
        link.href = url
        link.download = `${filenames[type]}.json`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      } else {
        // CSV download
        let csvContent = ''
        let data = result.data

        if (type === 'lead-fields' && data && data[0]?.fields) {
          data = data[0].fields
          const headers = ['displayName', 'name', 'dataType', 'length', 'updateable', 'createable']
          csvContent = convertToCSV(data, headers)
        } else if (type === 'activity-types') {
          const headers = ['id', 'name', 'description', 'primaryAttributeName', 'primaryAttributeType']
          csvContent = convertToCSV(data, headers)
        } else if (type === 'custom-objects') {
          const headers = ['name', 'displayName', 'apiName', 'description', 'createdAt', 'updatedAt']
          csvContent = convertToCSV(data, headers)
        }

        downloadCSV(csvContent, `${filenames[type]}.csv`)
      }

      const message = result.cached && result.lastUpdated
        ? `Downloaded (Cached: ${result.lastUpdated})`
        : result.lastUpdated
        ? `Downloaded (Updated: ${result.lastUpdated})`
        : 'Downloaded successfully'

      setStatuses(prev => ({ ...prev, [type]: message }))
      showToast(`${filenames[type]}.${format} downloaded successfully`, 'success')
    } catch (error: any) {
      console.error('Download error:', error)
      setStatuses(prev => ({ ...prev, [type]: 'Download failed' }))
      showToast(error.message || 'Failed to download data', 'error')
    } finally {
      setLoading(false)
    }
  }

  const renderPreviewTable = (type: DictItem['type']) => {
    const data = previews[type] || []
    if (data.length === 0) return null

    if (type === 'lead-fields') {
      return (
        <div className="table-container" style={{ marginTop: '16px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Display Name</th>
                <th>API Name</th>
                <th>Data Type</th>
                <th>Length</th>
              </tr>
            </thead>
            <tbody>
              {data.map((field, idx) => (
                <tr key={idx}>
                  <td>{field.displayName}</td>
                  <td><code>{field.name}</code></td>
                  <td>{field.dataType}</td>
                  <td>{field.length || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {counts[type] && counts[type] > 5 && (
            <div style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              Showing 5 of {counts[type]} fields • Download to see all
            </div>
          )}
        </div>
      )
    } else if (type === 'activity-types') {
      return (
        <div className="table-container" style={{ marginTop: '16px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Description</th>
                <th>Primary Attribute</th>
              </tr>
            </thead>
            <tbody>
              {data.map((activity, idx) => (
                <tr key={idx}>
                  <td>{activity.id}</td>
                  <td>{activity.name}</td>
                  <td>{activity.description || '-'}</td>
                  <td>{activity.primaryAttribute.name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {counts[type] && counts[type] > 5 && (
            <div style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              Showing 5 of {counts[type]} activity types • Download to see all
            </div>
          )}
        </div>
      )
    } else if (type === 'custom-objects') {
      return (
        <div className="table-container" style={{ marginTop: '16px' }}>
          <table className="data-table">
            <thead>
              <tr>
                {/* <th>Name</th> */}
                <th>Display Name</th>
                <th>API Name</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {data.map((obj, idx) => (
                <tr key={idx}>
                  {/* <td>{obj.name}</td> */}
                  <td>{obj.displayName}</td>
                  <td><code>{obj.name}</code></td>
                  <td>{obj.description || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {counts[type] && counts[type] > 5 && (
            <div style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              Showing 5 of {counts[type]} custom objects • Download to see all
            </div>
          )}
        </div>
      )
    }
  }

  return (
    <div className="view">
      <div className="view-header">
        <div>
          <h1>Data Dictionary</h1>
          <p>Preview and download complete schemas and definitions from your Marketo instance</p>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))' }}>
        {items.map(item => (
          <div key={item.type} className="card">
            <div className="card-header">
              <div>
                <h3>{item.label}</h3>
                {/* <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {counts[item.type] ? `${counts[item.type]} total` : 'Click to preview'}
                </p> */}
              </div>
              <span className="badge badge-primary">{counts[item.type] || '-'}</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '14px' }}>
              {item.description}
            </p>

            {/* Preview Button */}
            <button
              className="btn-secondary"
              onClick={() => loadPreview(item.type)}
              style={{ width: '100%', marginBottom: '12px' }}
            >
              {expandedPreview === item.type ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="18 15 12 9 6 15"></polyline>
                  </svg>
                  Hide Preview
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  Show Preview
                </>
              )}
            </button>

            {/* Preview Table */}
            {expandedPreview === item.type && renderPreviewTable(item.type)}

            {/* Download Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px' }}>
              <button
                className="btn-primary"
                onClick={() => downloadDataDictionary(item.type, 'json')}
                style={{ fontSize: '13px', padding: '10px 16px' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                JSON
              </button>
              <button
                className="btn-primary"
                onClick={() => downloadDataDictionary(item.type, 'csv')}
                style={{ fontSize: '13px', padding: '10px 16px' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                CSV
              </button>
            </div>

            {/* Status Message */}
            {statuses[item.type] && (
              <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                {statuses[item.type]}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h3>About Data Dictionary</h3>
        </div>
        <div className="alert alert-info">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <div>
            <strong>What is this?</strong>
            <p style={{ marginTop: '8px' }}>The Data Dictionary provides downloadable files containing complete schemas and metadata from your Marketo instance. Preview the first 5 items, then download the complete dataset in JSON or CSV format.</p>
            <p style={{ marginTop: '8px' }}><strong>Formats:</strong></p>
            <ul style={{ marginTop: '8px', marginLeft: '20px' }}>
              <li><strong>JSON:</strong> Complete structured data for integration and development</li>
              <li><strong>CSV:</strong> Spreadsheet format for analysis and documentation</li>
            </ul>
            <p style={{ marginTop: '8px' }}><strong>Data is cached for 24 hours</strong> to minimize API calls.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
