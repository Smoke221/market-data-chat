import { useState, useEffect } from 'react'
import { authService } from '../services/api'

interface LoginViewProps {
  onAuth: (authenticated: boolean) => void
  showToast: (message: string, type: 'success' | 'error' | 'info') => void
  setLoading: (loading: boolean) => void
  setLoadingText: (text: string) => void
}

export default function LoginView({ onAuth, showToast, setLoading, setLoadingText }: LoginViewProps) {
  const [baseUrl, setBaseUrl] = useState('')
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')

  useEffect(() => {
    loadConfigCredentials()
  }, [])

  const loadConfigCredentials = async () => {
    try {
      const response = await authService.getConfigCredentials()
      const data = response.data
      setBaseUrl(data.baseUrl || '')
      setClientId(data.clientId || '')
      setClientSecret(data.clientSecret || '')
    } catch (error) {
      console.error('Failed to load config credentials:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!baseUrl || !clientId || !clientSecret) {
      showToast('Please fill in all fields', 'error')
      return
    }

    setLoading(true)
    setLoadingText('Connecting to Marketo...')

    try {
      await authService.manualAuth(clientId, clientSecret, baseUrl)
      onAuth(true)
      showToast('Successfully connected to Marketo!', 'success')
    } catch (error: any) {
      showToast(error.response?.data?.error || 'Authentication failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Welcome to Marketo Workbench</h1>
          <p>Connect to your Marketo instance to unlock powerful analytics and management tools</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="base-url">Marketo Base URL</label>
            <input
              type="text"
              id="base-url"
              placeholder="https://123-ABC-456.mktorest.com"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="client-id">Client ID</label>
            <input
              type="text"
              id="client-id"
              placeholder="Your LaunchPoint Client ID"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="client-secret">Client Secret</label>
            <input
              type="password"
              id="client-secret"
              placeholder="Your LaunchPoint Client Secret"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary btn-lg" style={{ width: '100%' }}>
            <span>Connect to Marketo</span>
            <span>→</span>
          </button>
        </form>

        <div className="auth-features">
          <h3>What's included:</h3>
          <ul>
            <li>✓ Real-time API usage monitoring</li>
            <li>✓ Field health analysis</li>
            <li>✓ Data dictionary export</li>
            <li>✓ Instance optimization tools</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
