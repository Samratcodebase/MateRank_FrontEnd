import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../../api'
import { getErrorMessage } from '../../shared/tierUtils'
import './OperationsCenterUI.css'

const ranges = [
  { label: '1h', hours: 1, interval: 1 },
  { label: '6h', hours: 6, interval: 5 },
  { label: '24h', hours: 24, interval: 60 },
  { label: '7d', hours: 168, interval: 1440 },
]

const metrics = {
  cpu: { label: 'CPU', color: '#9aa8ff', unit: '%', max: 100, value: (item) => item.cpu?.usagePercent },
  memory: { label: 'Memory', color: '#70d6a0', unit: '%', max: 100, value: (item) => item.memory?.usagePercent },
  disk: { label: 'Disk', color: '#f2c879', unit: '%', max: 100, value: (item) => item.disk?.usagePercent },
  response: { label: 'Response', color: '#d39cff', unit: ' ms', value: (item) => item.requests?.averageResponseMs },
  requests: { label: 'Requests', color: '#71c7ec', unit: '', value: (item) => item.requests?.total },
}

function HistoryChart({ items, metric }) {
  const [hovered, setHovered] = useState(null)
  const config = metrics[metric]
  const values = items.map(config.value).map((value) => Number(value)).filter(Number.isFinite)
  const max = config.max ?? Math.max(1, ...values) * 1.1
  const validItems = items.filter((item) => Number.isFinite(Number(config.value(item))))
  const points = validItems.map((item, index) => {
    const value = Number(config.value(item))
    const x = validItems.length === 1 ? 460 : 40 + (index / (validItems.length - 1)) * 820
    const y = 20 + (1 - Math.min(value / max, 1)) * 190
    return { x, y, value, item }
  })
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const area = points.length ? `M ${points[0].x} 210 L ${line.replaceAll(' ', ' L ').replaceAll(',', ' ')} L ${points.at(-1).x} 210 Z` : ''

  if (!points.length) return <div className="history-empty">No metric samples in this range.</div>

  return (
    <div className="history-chart-wrap">
      <svg key={`${metric}-${items.length}`} className="history-chart-svg" viewBox="0 0 900 250" role="img" aria-label={`${config.label} history chart`}>
        {[20, 67.5, 115, 162.5, 210].map((y) => <line key={y} x1="40" x2="860" y1={y} y2={y} className="history-grid-line" />)}
        <path d={area} className="history-area" style={{ fill: config.color }} />
        <polyline points={line} fill="none" stroke={config.color} strokeWidth="3" className="history-line" />
        {points.map((point, index) => (
          <circle key={`${point.item.collectedAt}-${index}`} cx={point.x} cy={point.y} r="5" fill={config.color} className="history-point" onMouseEnter={() => setHovered(index)} onMouseLeave={() => setHovered(null)} />
        ))}
      </svg>
      {hovered != null && points[hovered] && (
        <div className="history-tooltip" style={{ left: `clamp(80px, ${points[hovered].x / 9}%, calc(100% - 80px))`, top: `${points[hovered].y / 2.5}%` }}>
          <strong>{points[hovered].value.toFixed(metric === 'requests' ? 0 : 1)}{config.unit}</strong>
          <span>{new Date(points[hovered].item.collectedAt).toLocaleString()}</span>
        </div>
      )}
    </div>
  )
}

export function OperationsCenterUI({ token, setToast }) {
  const [history, setHistory] = useState({ items: [] })
  const [range, setRange] = useState(ranges[2])
  const [metric, setMetric] = useState('cpu')
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [refreshSeconds, setRefreshSeconds] = useState(30)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [activeTool, setActiveTool] = useState('audit')
  const [audit, setAudit] = useState({ items: [] })
  const [rules, setRules] = useState([])
  const [alertHistory, setAlertHistory] = useState([])
  const [ruleName, setRuleName] = useState('')
  const [ruleType, setRuleType] = useState('cpu')
  const [ruleThreshold, setRuleThreshold] = useState('80')
  const [search, setSearch] = useState('')
  const [searchResult, setSearchResult] = useState(null)
  const [preferences, setPreferences] = useState({ layout: [], density: 'comfortable', hiddenCards: [], preferences: {} })
  const historyController = useRef(null)

  const loadHistory = useCallback(async (selected) => {
    historyController.current?.abort()
    const controller = new AbortController()
    historyController.current = controller
    const to = new Date()
    const from = new Date(to.getTime() - selected.hours * 60 * 60 * 1000)
    setLoadingHistory(true)
    try {
      setHistory(await api.getAdminServerStatsHistory(token, {
        from: from.toISOString(), to: to.toISOString(), interval: selected.interval,
      }, { signal: controller.signal }))
    } catch (error) {
      if (error.name !== 'AbortError') setToast(getErrorMessage(error))
    } finally {
      if (historyController.current === controller) setLoadingHistory(false)
    }
  }, [token, setToast])

  const loadAudit = useCallback(async () => {
    try { setAudit(await api.getAdminAudit(token, { page: 1, pageSize: 25 })) }
    catch (error) { setToast(getErrorMessage(error)) }
  }, [token, setToast])

  const loadAlerts = useCallback(async () => {
    try {
      const [ruleResult, historyResult] = await Promise.all([
        api.getAdminAlertRules(token), api.getAdminAlertHistory(token, 100),
      ])
      setRules(ruleResult || [])
      setAlertHistory(historyResult || [])
    } catch (error) { setToast(getErrorMessage(error)) }
  }, [token, setToast])

  const loadPreferences = useCallback(async () => {
    try { setPreferences(await api.getAdminDashboardPreferences(token)) }
    catch (error) { setToast(getErrorMessage(error)) }
  }, [token, setToast])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadHistory(ranges[2])
      loadAudit()
      loadAlerts()
      loadPreferences()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadHistory, loadAudit, loadAlerts, loadPreferences])

  useEffect(() => () => historyController.current?.abort(), [])

  useEffect(() => {
    if (!autoRefresh) return undefined
    const timer = window.setInterval(() => loadHistory(range), refreshSeconds * 1000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, refreshSeconds, range, loadHistory])

  const latest = history.items?.at(-1)
  const latestTime = latest?.collectedAt ? new Date(latest.collectedAt).getTime() : 0
  const historyToTime = history.to ? new Date(history.to).getTime() : 0
  const stale = latestTime > 0 && historyToTime > 0 && historyToTime - latestTime > 10 * 60 * 1000

  const createRule = async (event) => {
    event.preventDefault()
    try {
      await api.createAdminAlertRule(token, {
        name: ruleName.trim(), type: ruleType, threshold: Number(ruleThreshold),
        enabled: true, channels: ['in_app'],
      })
      setRuleName('')
      await loadAlerts()
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const runSearch = async (event) => {
    event.preventDefault()
    try { setSearchResult(await api.adminSearch(token, search.trim())) }
    catch (error) { setToast(getErrorMessage(error)) }
  }

  const savePreferences = async () => {
    try {
      setPreferences(await api.putAdminDashboardPreferences(token, preferences))
      setToast('Dashboard preferences saved.')
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const resetPreferences = async () => {
    try {
      setPreferences(await api.resetAdminDashboardPreferences(token))
      setToast('Dashboard preferences reset.')
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const exportAudit = async () => {
    try {
      const blob = await api.exportAdminAudit(token)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'materank-audit.csv'
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  return (
    <section className="operations-center server-history-focus">
      <div className="admin-page-heading">
        <div><span>Infrastructure timeline</span><h1>Operations Center</h1></div>
        <div className={`history-freshness${stale ? ' is-stale' : ''}`}>
          <span>{stale ? 'Stale data' : 'Live history'}</span>
          <strong>{latestTime ? `Updated ${new Date(latestTime).toLocaleString()}` : 'Waiting for snapshots'}</strong>
        </div>
      </div>

      <article className="admin-card history-hero operations-hero">
        <div className="history-toolbar">
          <div className="history-ranges">{ranges.map((item) => (
            <button key={item.label} type="button" className={range.label === item.label ? 'active' : ''} onClick={() => { setRange(item); loadHistory(item) }}>{item.label}</button>
          ))}</div>
          <div className="history-auto">
            <label><input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)} /> Auto refresh</label>
            <select value={refreshSeconds} onChange={(event) => setRefreshSeconds(Number(event.target.value))}><option value="10">10s</option><option value="30">30s</option><option value="60">60s</option></select>
            <button type="button" disabled={loadingHistory} onClick={() => loadHistory(range)}>{loadingHistory ? 'Refreshing…' : 'Refresh'}</button>
          </div>
        </div>
        {stale && <div className="history-stale-warning">The latest snapshot is older than 10 minutes. The server may be offline or snapshot storage may be delayed.</div>}
        <div className="history-summary">
          <div className="history-summary-card cpu-card"><span>CPU</span><strong>{latest?.cpu?.usagePercent ?? '—'}%</strong><small>Live utilization</small></div>
          <div className="history-summary-card memory-card"><span>Memory</span><strong>{latest?.memory?.usagePercent ?? '—'}%</strong><small>System usage</small></div>
          <div className="history-summary-card disk-card"><span>Disk</span><strong>{latest?.disk?.usagePercent ?? '—'}%</strong><small>Filesystem usage</small></div>
          <div className="history-summary-card response-card"><span>Response</span><strong>{latest?.requests?.averageResponseMs ?? '—'} ms</strong><small>Average latency</small></div>
          <div className="history-summary-card request-card"><span>Requests</span><strong>{latest?.requests?.total?.toLocaleString() ?? '—'}</strong><small>Since process start</small></div>
        </div>
        <div className="history-metric-tabs">{Object.entries(metrics).map(([key, config]) => (
          <button key={key} type="button" className={metric === key ? 'active' : ''} onClick={() => setMetric(key)}>{config.label}</button>
        ))}</div>
        <div className="history-chart-panel"><HistoryChart items={history.items || []} metric={metric} /></div>
      </article>

      <div className="history-secondary">
        <div className="history-tool-tabs">
          {['audit', 'alerts', 'search', 'preferences'].map((tool) => (
            <button key={tool} type="button" className={activeTool === tool ? 'active' : ''} onClick={() => setActiveTool(tool)}>{tool}</button>
          ))}
        </div>
        {activeTool === 'audit' && (
          <article className="admin-card history-tool-panel">
            <div className="card-title-row"><div><span className="card-kicker">Audit</span><h2>Recent activity</h2></div><button type="button" onClick={exportAudit}>Export CSV</button></div>
            <div className="recommended-list">{audit.items?.slice(0, 12).map((item) => <div key={item._id}><strong>{item.activity}</strong><span>{item.actorType} · {new Date(item.createdAt).toLocaleString()}</span></div>)}</div>
          </article>
        )}
        {activeTool === 'alerts' && (
          <article className="admin-card history-tool-panel">
            <div className="card-title-row"><div><span className="card-kicker">Alerts</span><h2>Rules & history</h2></div></div>
            <form className="recommended-form" onSubmit={createRule}>
              <input value={ruleName} onChange={(event) => setRuleName(event.target.value)} placeholder="Rule name" required />
              <select value={ruleType} onChange={(event) => setRuleType(event.target.value)}>{['cpu', 'memory', 'disk', 'status', 'error_rate', 'response_time', 'failed_logins', 'submission_volume'].map((type) => <option key={type} value={type}>{type}</option>)}</select>
              <input type="number" value={ruleThreshold} onChange={(event) => setRuleThreshold(event.target.value)} placeholder="Threshold" />
              <button type="submit">Add rule</button>
            </form>
            <div className="recommended-list">{rules.map((rule) => <div key={rule._id}><strong>{rule.name}</strong><span>{rule.type} ≥ {rule.threshold ?? '—'} · {rule.enabled ? 'enabled' : 'disabled'}</span><button type="button" onClick={() => api.testAdminAlert(token, { ruleId: rule._id }).then(loadAlerts).catch((error) => setToast(getErrorMessage(error)))}>Test</button><button type="button" onClick={() => api.updateAdminAlertRule(token, rule._id, { enabled: !rule.enabled }).then(loadAlerts).catch((error) => setToast(getErrorMessage(error)))}>{rule.enabled ? 'Disable' : 'Enable'}</button><button type="button" onClick={() => api.deleteAdminAlertRule(token, rule._id).then(loadAlerts).catch((error) => setToast(getErrorMessage(error)))}>Delete</button></div>)}</div>
            <div className="recommended-list alert-history">{alertHistory.slice(0, 6).map((item) => <div key={item._id}><strong>{item.ruleName}</strong><span>{item.message}</span></div>)}</div>
          </article>
        )}
        {activeTool === 'search' && (
          <article className="admin-card history-tool-panel">
            <div className="card-title-row"><div><span className="card-kicker">Search</span><h2>Global search</h2></div></div>
            <form className="recommended-form" onSubmit={runSearch}><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search admin data" /><button type="submit">Search</button></form>
            {searchResult && <div className="recommended-list">
              {searchResult.classmates?.map((item) => <div key={item.id}><strong>{item.name}</strong><span>Classmate · {item.group}</span></div>)}
              {searchResult.submissions?.map((item) => <div key={item.id}><strong>{item.rankedByName}</strong><span>Submission</span></div>)}
              {searchResult.features?.map((item) => <div key={item.key}><strong>{item.key}</strong><span>Feature · {item.enabled ? 'enabled' : 'disabled'}</span></div>)}
              {searchResult.rosters?.map((item) => <div key={item.id}><strong>{item.name}</strong><span>Roster · {item.group}</span></div>)}
              {searchResult.audit?.map((item) => <div key={item.id}><strong>{item.activity}</strong><span>Audit</span></div>)}
              {searchResult.serverHostnames?.map((item) => <div key={item.hostname}><strong>{item.hostname}</strong><span>Server hostname</span></div>)}
            </div>}
          </article>
        )}
        {activeTool === 'preferences' && (
          <article className="admin-card history-tool-panel">
            <div className="card-title-row"><div><span className="card-kicker">Customization</span><h2>Dashboard preferences</h2></div></div>
            <label className="recommended-preference">Density <select value={preferences.density} onChange={(event) => setPreferences({ ...preferences, density: event.target.value })}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
            <label className="recommended-preference">Hidden cards <input value={(preferences.hiddenCards || []).join(',')} onChange={(event) => setPreferences({ ...preferences, hiddenCards: event.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} placeholder="card ids, comma separated" /></label>
            <div className="recommended-actions"><button type="button" onClick={savePreferences}>Save</button><button type="button" onClick={resetPreferences}>Reset</button></div>
          </article>
        )}
      </div>
    </section>
  )
}
