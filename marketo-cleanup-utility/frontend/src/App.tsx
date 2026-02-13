import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import LoginView from './views/LoginView'
import DashboardView from './views/DashboardView'
import UsageView from './views/UsageView'
import FieldHealthView from './views/FieldHealthView'
import DataDictionaryView from './views/DataDictionaryView'
import CleanupView from './views/CleanupView'
import CustomObjectsView from './views/CustomObjectsView'
import Toast from './components/Toast'

import LoadingOverlay from './components/LoadingOverlay'
import { AppState, Toast as ToastType } from './types'
import './styles/sidebar.css'

function App() {
  const [state, setState] = useState<AppState>({
    authenticated: false,
    currentView: 'login',
    dashboardData: null,
    usageData: null,
    fieldHealthData: null,
  })

  const [toasts, setToasts] = useState<ToastType[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingText, setLoadingText] = useState('Loading...')

  // Check if already authenticated on mount
  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('marketo_authenticated')
    if (isAuthenticated === 'true') {
      setState(prev => ({ 
        ...prev, 
        authenticated: true,
        currentView: 'dashboard'
      }))
    }
  }, [])

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now()
    const toast: ToastType = { id, message, type }
    setToasts(prev => [...prev, toast])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 4000)
  }

  const switchView = (view: string) => {
    if (state.authenticated || view === 'login') {
      setState(prev => ({ ...prev, currentView: view }))
    }
  }

  const handleAuth = (authenticated: boolean) => {
    setState(prev => ({ ...prev, authenticated }))
    if (authenticated) {
      sessionStorage.setItem('marketo_authenticated', 'true')
      switchView('dashboard')
    }
  }

  const renderView = () => {
    switch (state.currentView) {
      case 'login':
        return <LoginView onAuth={handleAuth} showToast={showToast} setLoading={setLoading} setLoadingText={setLoadingText} />
      case 'dashboard':
        return <DashboardView state={state} setState={setState} showToast={showToast} setLoading={setLoading} setLoadingText={setLoadingText} switchView={switchView} />
      case 'usage':
        return <UsageView state={state} setState={setState} showToast={showToast} setLoading={setLoading} setLoadingText={setLoadingText} />
      case 'field-health':
        return <FieldHealthView state={state} setState={setState} showToast={showToast} setLoading={setLoading} setLoadingText={setLoadingText} />
      case 'data-dictionary':
        return <DataDictionaryView showToast={showToast} setLoading={setLoading} setLoadingText={setLoadingText} />
      case 'custom-objects':
        return <CustomObjectsView state={state} setState={setState} showToast={showToast} setLoading={setLoading} setLoadingText={setLoadingText} />
      case 'cleanup':
        return <CleanupView />
      default:
        return <LoginView onAuth={handleAuth} showToast={showToast} setLoading={setLoading} setLoadingText={setLoadingText} />
    }
  }

  return (
    <div className="app-container">
      <Sidebar currentView={state.currentView} authenticated={state.authenticated} onViewChange={switchView} />
      <main className="main-content">
        {renderView()}
      </main>
      <LoadingOverlay visible={loading} text={loadingText} />
      <div className="toast-container">
        {toasts.map(toast => (
          <Toast key={toast.id} message={toast.message} type={toast.type} />
        ))}
      </div>
    </div>
  )
}

export default App
