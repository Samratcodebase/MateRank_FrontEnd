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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadHistory(ranges[2])
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadHistory])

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

    </section>
  )
}
