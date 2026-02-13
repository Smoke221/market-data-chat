import axios from 'axios'

const API_BASE = '/api'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
})

export const authService = {
  getConfigCredentials: () => api.get('/config-credentials'),
  manualAuth: (clientId: string, clientSecret: string, baseUrl: string) =>
    api.post('/manual-auth', { clientId, clientSecret, baseUrl }),
}

export const dashboardService = {
  getStats: (refresh = false) => api.get('/stats', { params: { refresh } }),
}

export const usageService = {
  getUsage: (refresh = false) => api.get('/usage', { params: { refresh } }),
}

export const fieldHealthService = {
  analyze: (sampleSize = 100, refresh = false) =>
    api.get('/field-health', { params: { sampleSize, refresh } }),
}

export const dataDictionaryService = {
  getLeadFields: (refresh = false) =>
    api.get('/data-dictionary/lead-fields', { params: { refresh } }),
  getActivityTypes: (refresh = false) =>
    api.get('/data-dictionary/activity-types', { params: { refresh } }),
  getCustomObjects: (refresh = false) =>
    api.get('/data-dictionary/custom-objects', { params: { refresh } }),
}

export const cacheService = {
  clear: () => api.post('/cache/clear'),
  getStatus: () => api.get('/cache/status'),
}

export default api
