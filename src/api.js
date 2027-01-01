const LOCAL_API_BASE_URL = 'http://localhost:5000'
const DEFAULT_API_BASE_URL = 'https://api.samrat.info'
const isLocalBrowser = typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)

export const API_BASE_URL = (
  isLocalBrowser
    ? LOCAL_API_BASE_URL
    : import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...options.headers,
    },
  })

  const body = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const message = body?.error?.message || `Request failed (${response.status})`
    const error = new Error(message)
    error.code = body?.error?.code
    error.status = response.status
    error.details = body?.error?.details
    throw error
  }
  return body?.data
}

function buildQuery(filters = {}) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, value)
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}

export const api = {
  health: () => request('/health'),
  getPublicConfig: () => request('/public/config'),
  recordVisitor: (visitor) =>
    request('/public/visitors', {
      method: 'POST',
      body: JSON.stringify(visitor),
    }),
  updateVisitorLocation: (id, location) =>
    request(`/public/visitors/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(location),
    }),
  getRoster: (group) => request(`/rosters/${encodeURIComponent(group)}`),
  listRankings: () => request('/rankings'),
  getRanking: (id) => request(`/rankings/${encodeURIComponent(id)}`),
  submitRanking: (submission) =>
    request('/submissions', {
      method: 'POST',
      body: JSON.stringify(submission),
    }),
  submitTopThree: (submission) =>
    request('/top-three', {
      method: 'POST',
      body: JSON.stringify(submission),
    }),
  createRankingDraft: (draft) =>
    request('/ranking-drafts', {
      method: 'POST',
      body: JSON.stringify({ draft }),
    }),
  getRankingDraft: (id, accessToken) =>
    request(`/ranking-drafts/${encodeURIComponent(id)}`, {
      headers: { 'X-Draft-Token': accessToken },
    }),
  updateRankingDraft: (id, accessToken, draft) =>
    request(`/ranking-drafts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'X-Draft-Token': accessToken },
      body: JSON.stringify({ draft }),
    }),
  adminLogin: (email, password) =>
    request('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getAdminDashboardOverview: (token, filters = {}) =>
    request(`/admin/dashboard/overview${buildQuery(filters)}`, { token }),
  getAdminVisitors: (token, filters = {}) =>
    request(`/admin/visitors${buildQuery(filters)}`, { token }),
  getAdminServerStats: (token) =>
    request('/admin/server-stats', { token }),
  getAdminServerStatsHistory: (token, filters = {}, options = {}) =>
    request(`/admin/server-stats/history${buildQuery(filters)}`, { ...options, token }),
  getAdminLogs: (token, filters = {}) =>
    request(`/admin/logs${buildQuery(filters)}`, { token }),
  archiveAdminLogs: (token) =>
    request('/admin/logs/archive', { method: 'POST', token }),
  exportAdminLogs: async (token, source = 'combined') => {
    const response = await fetch(`${API_BASE_URL}/api/admin/logs/export${buildQuery({ source })}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) throw new Error(`Log export failed (${response.status})`)
    return response.blob()
  },
  getAdminPeopleAnalytics: (token, filters = {}) =>
    request(`/admin/dashboard/people${buildQuery(filters)}`, { token }),
  getAdminTopThree: (token) =>
    request('/admin/dashboard/top-three', { token }),
  getAdminSubmissions: (token, filters = {}) =>
    request(`/admin/submissions${buildQuery(filters)}`, { token }),
  getAdminSubmission: (token, id) =>
    request(`/admin/submissions/${encodeURIComponent(id)}`, { token }),
  updateAdminSubmission: (token, id, update) =>
    request(`/admin/submissions/${encodeURIComponent(id)}`, {
      method: 'PATCH', token, body: JSON.stringify(update),
    }),
  restoreAdminSubmission: (token, id) =>
    request(`/admin/submissions/${encodeURIComponent(id)}/restore`, {
      method: 'POST', token,
    }),
  bulkDeleteAdminSubmissions: (token, ids) =>
    request('/admin/submissions/bulk-delete', {
      method: 'POST', token, body: JSON.stringify({ ids }),
    }),
  exportSelectedAdminSubmissions: async (token, ids) => {
    const response = await fetch(`${API_BASE_URL}/api/admin/submissions/export-selected.csv?ids=${ids.map(encodeURIComponent).join(',')}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) throw new Error(`Selected export failed (${response.status})`)
    return response.blob()
  },
  getAdminDuplicateSubmissions: (token) =>
    request('/admin/submissions/duplicates', { token }),
  compareAdminSubmissions: (token, rater) =>
    request(`/admin/submissions/compare${buildQuery({ rater })}`, { token }),
  exportAdminSubmissions: async (token, filters = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/admin/submissions/export.csv${buildQuery(filters)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) {
      const body = await response.json().catch(() => null)
      const error = new Error(body?.error?.message || `Request failed (${response.status})`)
      error.code = body?.error?.code
      error.status = response.status
      error.details = body?.error?.details
      throw error
    }
    return response.blob()
  },
  deleteSubmission: (token, id) =>
    request(`/admin/submissions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    }),
  getAdminFeatures: (token) => request('/admin/features', { token }),
  getAdminRosters: (token) => request('/admin/rosters', { token }),
  updateRosterPerson: (token, group, personId, name) =>
    request(`/admin/rosters/${encodeURIComponent(group)}/people/${encodeURIComponent(personId)}`, {
      method: 'PATCH', token, body: JSON.stringify({ name }),
    }),
  addRosterPerson: (token, group, name) =>
    request(`/admin/rosters/${encodeURIComponent(group)}/people`, {
      method: 'POST',
      token,
      body: JSON.stringify({ name }),
    }),
  deleteRosterPerson: (token, group, personId) =>
    request(`/admin/rosters/${encodeURIComponent(group)}/people/${encodeURIComponent(personId)}`, {
      method: 'DELETE',
      token,
    }),
  updateAdminFeature: (token, key, enabled) =>
    request(`/admin/features/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ enabled }),
    }),
  createRanking: (token, ranking) =>
    request('/rankings', {
      method: 'POST',
      token,
      body: JSON.stringify(ranking),
    }),
  updateRanking: (token, id, ranking) =>
    request(`/rankings/${encodeURIComponent(id)}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(ranking),
    }),
  deleteRanking: (token, id) =>
    request(`/rankings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    }),
}
