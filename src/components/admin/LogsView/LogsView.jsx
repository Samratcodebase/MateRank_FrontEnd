import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../../api'
import { getErrorMessage } from '../../shared/tierUtils'
import './LogsView.css'

const levels = ['all', 'error', 'warn', 'http', 'info', 'debug']
const levelColors = {
  error: '#ff7185',
  warn: '#f2c879',
  http: '#71c7ec',
  info: '#9aa8ff',
  debug: '#c69bd8',
}

function levelClass(level) {
  return ['error', 'warn', 'http', 'info', 'debug'].includes(level) ? level : 'info'
}

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    const target = Number(value) || 0
    let frame
    let start
    const tick = (timestamp) => {
      if (!start) start = timestamp
      const progress = Math.min((timestamp - start) / 700, 1)
      const eased = 1 - (1 - progress) ** 4
      setDisplay(Math.round(target * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <>{display.toLocaleString()}</>
}

function TimelineChart({ items }) {
  const [hovered, setHovered] = useState(null)
  const heatmap = useMemo(() => {
    const dated = items
      .map((item) => ({
        time: item.timestamp ? new Date(item.timestamp).getTime() : NaN,
        level: levelClass(item.level?.toLowerCase()),
      }))
      .filter((entry) => Number.isFinite(entry.time))
    if (!dated.length) return []
    const min = Math.min(...dated.map((entry) => entry.time))
    const max = Math.max(...dated.map((entry) => entry.time))
    const span = Math.max(max - min, 1)
    const severities = ['error', 'warn', 'http', 'info', 'debug']
    const buckets = Array.from({ length: 24 }, () => ({
      total: 0,
      levels: { error: 0, warn: 0, http: 0, info: 0, debug: 0 },
    }))
    dated.forEach((entry) => {
      const index = Math.min(23, Math.floor(((entry.time - min) / span) * 24))
      buckets[index].total += 1
      buckets[index].levels[entry.level] += 1
    })
    const rowPeaks = severities.map((name) => Math.max(1, ...buckets.map((bucket) => bucket.levels[name])))
    return {
      buckets,
      severities,
      rowPeaks,
      labels: buckets.map((_, index) => new Date(min + (span * index / 23)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
    }
  }, [items])

  if (!heatmap.buckets) {
    return <div className="logs-chart-empty">Timestamped records are needed for the activity timeline.</div>
  }
  const hoveredBucket = hovered ? heatmap.buckets[hovered.bucket] : null
  const hoveredLevel = hovered ? heatmap.severities[hovered.row] : null
  return (
    <div className="logs-timeline-chart">
      <svg viewBox="0 0 900 220" role="img" aria-label="Log activity temporal heatmap">
        <defs>
          <filter id="logsHeatGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {heatmap.severities.map((name, row) => (
          <text key={name} x="43" y={39 + row * 35} textAnchor="end" className="logs-heat-label">{name}</text>
        ))}
        {heatmap.buckets.map((bucket, column) => heatmap.severities.map((name, row) => {
          const count = bucket.levels[name]
          const intensity = count ? .16 + (count / heatmap.rowPeaks[row]) * .84 : .035
          return (
            <rect
              key={`${column}-${name}`}
              x={70 + column * 34}
              y={24 + row * 35}
              width="28"
              height="28"
              rx="7"
              fill={levelColors[name]}
              opacity={intensity}
              className={`logs-heat-cell${hovered?.bucket === column && hovered?.row === row ? ' is-hovered' : ''}`}
              style={{ '--cell-delay': `${column * 22 + row * 28}ms`, '--cell-color': levelColors[name], '--cell-opacity': intensity }}
              onMouseEnter={() => setHovered({ bucket: column, row })}
              onMouseLeave={() => setHovered(null)}
            />
          )
        }))}
        {[0, 6, 12, 18, 23].map((index) => (
          <text key={index} x={84 + index * 34} y="213" textAnchor="middle" className="logs-heat-time">{heatmap.labels[index]}</text>
        ))}
        <line x1="70" x2="70" y1="8" y2="190" className="logs-heat-scan" />
      </svg>
      {hovered && hoveredBucket && hoveredLevel && (
        <div className="logs-heat-tooltip" style={{ left: `${Math.min(91, Math.max(9, ((70 + hovered.bucket * 34) / 900) * 100))}%`, top: `${Math.max(14, ((24 + hovered.row * 35) / 220) * 100)}%` }}>
          <strong>{hoveredBucket.levels[hoveredLevel]} {hoveredLevel}</strong>
          <span>{heatmap.labels[hovered.bucket]} · {hoveredBucket.total} total</span>
        </div>
      )}
    </div>
  )
}

function SeverityMosaic({ counts, total }) {
  const ordered = ['error', 'warn', 'http', 'info', 'debug']
  return (
    <div className="logs-severity-mosaic">
      {ordered.map((name, index) => (
        <div
          key={name}
          className="logs-mosaic-tile"
          style={{
            '--tile-color': levelColors[name],
            '--tile-weight': Math.max(.18, total ? counts[name] / total : .2),
            '--tile-delay': `${index * 90}ms`,
          }}
        >
          <div><i /><span>{name}</span></div>
          <strong><AnimatedNumber value={counts[name]} /></strong>
          <em>{total ? Math.round((counts[name] / total) * 100) : 0}% share</em>
        </div>
      ))}
    </div>
  )
}

export function LogsView({ token, setToast }) {
  const [source, setSource] = useState('combined')
  const [level, setLevel] = useState('all')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [live, setLive] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [error, setError] = useState('')
  const [archiving, setArchiving] = useState(false)

  const loadLogs = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true)
    setError('')
    try {
      const result = await api.getAdminLogs(token, {
        source,
        level: level === 'all' ? '' : level,
        search: search.trim(),
        limit: 2000,
      })
      setItems(result.items || [])
      setLastUpdated(new Date())
    } catch (requestError) {
      const message = getErrorMessage(requestError)
      setError(message)
      if (!quiet) setToast(message)
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [token, source, level, search, setToast])

  useEffect(() => {
    const timer = window.setTimeout(() => loadLogs(), 0)
    return () => window.clearTimeout(timer)
  }, [loadLogs])

  useEffect(() => {
    if (!live) return undefined
    const timer = window.setInterval(() => loadLogs(true), 10000)
    return () => window.clearInterval(timer)
  }, [live, loadLogs])

  const filtered = useMemo(() => items.filter((item) => {
    if (level !== 'all' && item.level?.toLowerCase() !== level) return false
    if (!search.trim()) return true
    return JSON.stringify(item).toLowerCase().includes(search.trim().toLowerCase())
  }), [items, level, search])
  const counts = useMemo(() => filtered.reduce((result, item) => {
    const key = levelClass(item.level?.toLowerCase())
    result[key] = (result[key] || 0) + 1
    return result
  }, { error: 0, warn: 0, http: 0, info: 0, debug: 0 }), [filtered])
  const errorCount = counts.error
  const warningCount = counts.warn
  const httpCount = counts.http

  const exportLogs = async () => {
    try {
      const blob = await api.exportAdminLogs(token, source)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `materank-${source}-${new Date().toISOString().slice(0, 10)}.log`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (requestError) {
      setToast(getErrorMessage(requestError))
    }

  }

  const archiveLogs = async () => {
    if (!window.confirm('Archive current combined/error logs to MongoDB, then delete the local log files?')) return
    setArchiving(true)
    try {
      const result = await api.archiveAdminLogs(token)
      setToast(`Archived ${result.archived} records to MongoDB; deleted ${result.deletedFiles} local log files.`)
      await loadLogs(true)
    } catch (requestError) {
      setToast(getErrorMessage(requestError))
    } finally {
      setArchiving(false)
    }
  }

  return (
    <section className="logs-workspace">
      <header className="logs-heading">
        <div>
          <span className="logs-kicker">Backend telemetry / Live console</span>
          <h1>System Logs</h1>
          <p>Inspect Winston application records, HTTP requests, warnings, and errors without leaving the dashboard.</p>
        </div>
        <div className="logs-heading-actions">
          <button type="button" className="logs-secondary-button" onClick={exportLogs}>↓ Export .log</button>
          <button type="button" className="logs-archive-button" disabled={archiving} onClick={archiveLogs}>{archiving ? 'Archiving…' : '◉ Archive to MongoDB'}</button>
          <button type="button" className="logs-refresh-button" disabled={loading} onClick={() => loadLogs()}>{loading ? 'Reading…' : '↻ Refresh'}</button>
        </div>
      </header>

      <div className="logs-status-bar">
        <div className={`logs-live-indicator${live ? ' is-live' : ''}`}><i /><span>{live ? 'Live stream' : 'Live paused'}</span></div>
        <div><span>Last update</span><strong>{lastUpdated ? lastUpdated.toLocaleTimeString() : 'Waiting'}</strong></div>
        <div><span>Records loaded</span><strong>{items.length.toLocaleString()}</strong></div>
        <label className="logs-live-toggle"><input type="checkbox" checked={live} onChange={(event) => setLive(event.target.checked)} /> Auto refresh 10s</label>
      </div>

      <div className="logs-analytics-grid">
        <article className="logs-stat-card logs-stat-total">
          <div><span>Total records</span><strong><AnimatedNumber value={filtered.length} /></strong><small>In current view</small></div>
          <i>↗</i>
        </article>
        <article className="logs-stat-card logs-stat-errors">
          <div><span>Errors</span><strong><AnimatedNumber value={errorCount} /></strong><small>Needs attention</small></div>
          <i>!</i>
        </article>
        <article className="logs-stat-card logs-stat-warnings">
          <div><span>Warnings</span><strong><AnimatedNumber value={warningCount} /></strong><small>Review recommended</small></div>
          <i>△</i>
        </article>
        <article className="logs-stat-card logs-stat-http">
          <div><span>HTTP records</span><strong><AnimatedNumber value={httpCount} /></strong><small>Request activity</small></div>
          <i>⇄</i>
        </article>
      </div>

      <div className="logs-charts-grid">
        <article className="logs-chart-card logs-timeline-card">
          <div className="logs-chart-heading"><div><span>Log volume</span><h2>Activity timeline</h2></div><small><i /> Live records</small></div>
          <TimelineChart items={filtered} />
        </article>
        <article className="logs-chart-card logs-severity-card">
          <div className="logs-chart-heading"><div><span>Severity mix</span><h2>Log distribution</h2></div><small>{filtered.length} total</small></div>
          <SeverityMosaic counts={counts} total={filtered.length} />
        </article>
      </div>

      <div className="logs-toolbar">
        <div className="logs-source-tabs">
          <button type="button" className={source === 'combined' ? 'active' : ''} onClick={() => setSource('combined')}><i /> Combined log</button>
          <button type="button" className={source === 'error' ? 'active' : ''} onClick={() => setSource('error')}><i /> Error log</button>
        </div>
        <div className="logs-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search message, path, activity, metadata…" /></div>
        <div className="logs-level-filter">{levels.map((item) => (
          <button type="button" key={item} className={level === item ? 'active' : ''} onClick={() => setLevel(item)}>{item}</button>
        ))}</div>
      </div>

      {error && <div className="logs-error-banner">{error}</div>}
      <article className="logs-console">
        <div className="logs-console-top">
          <div><i /><i /><i /></div>
          <span>{source}.log · {filtered.length.toLocaleString()} visible records</span>
          <small>{source === 'combined' ? 'Application + HTTP activity' : 'Error-level records only'}</small>
        </div>
        <div className="logs-console-body">
          {!filtered.length && !loading && <div className="logs-empty"><strong>No matching log records</strong><span>Try another source, level, or search phrase.</span></div>}
          {loading && !items.length && <div className="logs-empty"><strong>Reading backend logs…</strong><span>Parsing Winston JSON records.</span></div>}
          {filtered.map((item, index) => (
            <details className="logs-record" key={`${item.id}-${index}`} style={{ '--record-delay': `${Math.min(index * 35, 420)}ms` }} open={index === 0 && item.level === 'error'}>
              <summary>
                <time>{item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Unknown time'}</time>
                <b className={`logs-level logs-level-${levelClass(item.level?.toLowerCase())}`}>{item.level || 'info'}</b>
                <span className="logs-message">{item.message}</span>
                {item.metadata?.activity && <em>{item.metadata.activity}</em>}
              </summary>
              <div className="logs-record-details">
                <div><span>Service</span><strong>{item.service || 'materank-backend'}</strong></div>
                <div><span>Activity</span><strong>{item.metadata?.activity || '—'}</strong></div>
                <div><span>Method</span><strong>{item.metadata?.method || '—'}</strong></div>
                <div><span>Path</span><strong>{item.metadata?.path || '—'}</strong></div>
                <pre>{JSON.stringify(item.metadata || {}, null, 2)}</pre>
              </div>
            </details>
          ))}
        </div>
      </article>
    </section>
  )
}
