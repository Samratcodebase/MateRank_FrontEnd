const finiteNumber = (value) => {
  if (value === '' || value === null || value === undefined) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}
const formatPercent = (value) => {
  const number = finiteNumber(value)
  return number == null ? '—' : `${number.toFixed(1)}%`
}
const formatFixed = (value, digits = 2) => {
  const number = finiteNumber(value)
  return number == null ? '—' : number.toFixed(digits)
}
const formatLocale = (value) => {
  const number = finiteNumber(value)
  return number == null ? '—' : number.toLocaleString()
}
const safeText = (value) => {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value)
  return '—'
}

function ServerGauge({ label, value, color }) {
  const number = finiteNumber(value)
  const percent = number == null ? 0 : Math.max(0, Math.min(100, number))
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (percent / 100) * circumference
  return (
    <article className="server-chart-card server-chart-enter">
      <div className="server-chart-title"><span>{label}</span><strong>{number == null ? '—' : `${number.toFixed(1)}%`}</strong></div>
      <svg className="server-gauge" viewBox="0 0 110 110" role="img" aria-label={`${label}: ${number == null ? 'unavailable' : `${number.toFixed(1)} percent`}`}>
        <circle cx="55" cy="55" r={radius} className="server-gauge-track" />
        <circle cx="55" cy="55" r={radius} className="server-gauge-value" style={{ '--gauge-color': color, '--gauge-offset': dashOffset, '--gauge-circumference': circumference }} />
      </svg>
      <span className="server-chart-caption">{number == null ? 'Metric unavailable' : `${percent.toFixed(1)}% of current capacity`}</span>
    </article>
  )
}

function ServerTrafficChart({ requests }) {
  const total = finiteNumber(requests?.total)
  const active = finiteNumber(requests?.active)
  const errors = finiteNumber(requests?.errors)
  const perMinute = finiteNumber(requests?.perMinute)
  const values = [
    { label: 'Total', value: total, color: '#8b9cff' },
    { label: 'Active', value: active, color: '#70d6cf' },
    { label: 'Errors', value: errors, color: '#ed7b86' },
    { label: 'Per minute', value: perMinute, color: '#f3c969' },
  ]
  const max = Math.max(1, ...values.map((item) => item.value ?? 0))
  return (
    <article className="admin-card server-traffic-chart server-chart-enter">
      <div className="card-title-row"><div><span className="card-kicker">Live traffic</span><h2>Request snapshot</h2></div><span className="chart-caption">Current</span></div>
      <div className="server-bar-chart">{values.map((item, index) => {
        const width = item.value == null ? 0 : Math.max(2, (item.value / max) * 100)
        return (
          <div className="server-bar-row" key={item.label}>
            <div><span>{item.label}</span><strong>{item.value == null ? '—' : item.value.toLocaleString()}</strong></div>
            <div className="server-bar-track"><span className="server-bar-value" style={{ '--bar-color': item.color, '--bar-width': `${width}%`, '--bar-delay': `${index * 0.12}s` }} /></div>
          </div>
        )
      })}</div>
    </article>
  )
}

import './ServerStatsView.css'

export function ServerStatsView({ serverStats, loadingServerStats, refreshServerStats }) {
  return (
    <section>
      <div className="admin-page-heading">
        <div><span>Live infrastructure</span><h1>Server stats</h1></div>
        <button type="button" className="export-button server-refresh-button" disabled={loadingServerStats} onClick={refreshServerStats}>
          <span aria-hidden="true" className={`server-refresh-icon ${loadingServerStats ? 'is-loading' : ''}`}>↻</span>
          {loadingServerStats ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      {!serverStats && !loadingServerStats && (
        <div className="server-stats-empty"><strong>Server statistics are not loaded.</strong><span>Refresh to request live data from the backend.</span><button type="button" onClick={refreshServerStats}>Load server stats</button></div>
      )}
      {serverStats && (
        <>
          <div className="server-status-row server-stat-enter">
            <span className={`server-status-dot ${serverStats.status === 'healthy' ? 'healthy' : 'degraded'}`} />
            <div><strong>{serverStats.status === 'healthy' ? 'Server healthy' : 'Server degraded'}</strong><span>Collected {serverStats.collectedAt ? new Date(serverStats.collectedAt).toLocaleString() : '—'}</span></div>
            <span>{safeText(serverStats.host?.hostname) === '—' ? 'Unknown host' : safeText(serverStats.host?.hostname)}</span>
          </div>
          <div className="metric-grid server-metrics">
            <article className="server-stat-enter server-stat-delay-1"><span>Uptime</span><strong>{serverStats.uptimeSeconds != null ? `${Math.floor(serverStats.uptimeSeconds / 86400)}d ${Math.floor((serverStats.uptimeSeconds % 86400) / 3600)}h` : '—'}</strong><small>{serverStats.uptimeSeconds != null ? `${Math.floor(serverStats.uptimeSeconds / 60).toLocaleString()} minutes` : 'Unavailable'}</small></article>
            <article className="server-stat-enter server-stat-delay-2"><span>CPU usage</span><strong>{formatPercent(serverStats.cpu?.usagePercent)}</strong><small>{serverStats.cpu?.cores != null ? `${safeText(serverStats.cpu.cores)} logical cores` : 'Core count unavailable'}</small></article>
            <article className="server-stat-enter server-stat-delay-3"><span>Memory used</span><strong>{formatPercent(serverStats.memory?.usagePercent)}</strong><small>{serverStats.memory?.usedBytes != null ? `${Math.round(serverStats.memory.usedBytes / 1073741824 * 10) / 10} GB used` : 'Unavailable'}</small></article>
            <article className="server-stat-enter server-stat-delay-4"><span>Disk used</span><strong>{formatPercent(serverStats.disk?.usagePercent)}</strong><small>{serverStats.disk?.usedBytes != null ? `${Math.round(serverStats.disk.usedBytes / 1073741824 * 10) / 10} GB used` : 'Unavailable'}</small></article>
          </div>
          <div className="server-chart-grid">
            <ServerGauge label="CPU usage" value={serverStats.cpu?.usagePercent} color="#8b9cff" />
            <ServerGauge label="Memory usage" value={serverStats.memory?.usagePercent} color="#70d6cf" />
            <ServerGauge label="Disk usage" value={serverStats.disk?.usagePercent} color="#f3c969" />
            <ServerTrafficChart requests={serverStats.requests} />
          </div>
          <div className="server-detail-grid">
            <article className="admin-card server-detail-enter server-stat-delay-1"><div className="card-title-row"><div><span className="card-kicker">Runtime</span><h2>Process</h2></div></div><dl className="server-detail-list">
              <div><dt>Node.js</dt><dd>{safeText(serverStats.process?.nodeVersion)}</dd></div><div><dt>Environment</dt><dd>{safeText(serverStats.process?.environment)}</dd></div><div><dt>Process ID</dt><dd>{safeText(serverStats.process?.pid)}</dd></div><div><dt>Heap used</dt><dd>{serverStats.process?.heapUsedBytes != null ? `${Math.round(serverStats.process.heapUsedBytes / 1048576)} MB` : '—'}</dd></div><div><dt>RSS</dt><dd>{serverStats.process?.rssBytes != null ? `${Math.round(serverStats.process.rssBytes / 1048576)} MB` : '—'}</dd></div>
            </dl></article>
            <article className="admin-card server-detail-enter server-stat-delay-2"><div className="card-title-row"><div><span className="card-kicker">Host</span><h2>Operating system</h2></div></div><dl className="server-detail-list">
              <div><dt>Platform</dt><dd>{safeText(serverStats.host?.platform)}</dd></div><div><dt>Architecture</dt><dd>{safeText(serverStats.host?.arch)}</dd></div><div><dt>Release</dt><dd>{safeText(serverStats.host?.release)}</dd></div><div><dt>Load 1m</dt><dd>{formatFixed(serverStats.cpu?.loadAverage?.[0])}</dd></div><div><dt>Load 5m</dt><dd>{formatFixed(serverStats.cpu?.loadAverage?.[1])}</dd></div><div><dt>Load 15m</dt><dd>{formatFixed(serverStats.cpu?.loadAverage?.[2])}</dd></div>
            </dl></article>
            <article className="admin-card server-detail-enter server-stat-delay-3"><div className="card-title-row"><div><span className="card-kicker">Traffic</span><h2>Requests</h2></div></div><dl className="server-detail-list">
              <div><dt>Total requests</dt><dd>{formatLocale(serverStats.requests?.total)}</dd></div><div><dt>Active requests</dt><dd>{safeText(serverStats.requests?.active)}</dd></div><div><dt>Errors</dt><dd>{formatLocale(serverStats.requests?.errors)}</dd></div><div><dt>Requests / minute</dt><dd>{formatFixed(serverStats.requests?.perMinute, 1)}</dd></div><div><dt>Average response</dt><dd>{finiteNumber(serverStats.requests?.averageResponseMs) == null ? '—' : `${finiteNumber(serverStats.requests?.averageResponseMs).toFixed(1)} ms`}</dd></div>
            </dl></article>
            <article className="admin-card server-detail-enter server-stat-delay-4"><div className="card-title-row"><div><span className="card-kicker">Storage</span><h2>Disk and network</h2></div></div><dl className="server-detail-list">
              <div><dt>Total disk</dt><dd>{serverStats.disk?.totalBytes != null ? `${Math.round(serverStats.disk.totalBytes / 1073741824 * 10) / 10} GB` : '—'}</dd></div><div><dt>Free disk</dt><dd>{serverStats.disk?.freeBytes != null ? `${Math.round(serverStats.disk.freeBytes / 1073741824 * 10) / 10} GB` : '—'}</dd></div><div><dt>Network in</dt><dd>{serverStats.network?.bytesReceived != null ? `${Math.round(serverStats.network.bytesReceived / 1048576)} MB` : '—'}</dd></div><div><dt>Network out</dt><dd>{serverStats.network?.bytesSent != null ? `${Math.round(serverStats.network.bytesSent / 1048576)} MB` : '—'}</dd></div>
            </dl></article>
          </div>
        </>
      )}
      {loadingServerStats && <div className="server-loading">Loading live server statistics…</div>}
    </section>
  )
}
