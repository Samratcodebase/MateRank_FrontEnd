import { useEffect, useState } from 'react'
import { ActivityChart } from '../../shared/ActivityChart'
import { TierMix } from '../../shared/TierMix'
import { initials } from '../../shared/tierUtils'
import './OverviewView.css'

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (typeof value !== 'number') {
      setDisplay(0)
      return undefined
    }
    let frame
    let start
    const duration = 900
    const tick = (timestamp) => {
      if (!start) start = timestamp
      const progress = Math.min((timestamp - start) / duration, 1)
      const eased = 1 - (1 - progress) ** 4
      setDisplay(Math.round(value * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <>{typeof value === 'number' ? display.toLocaleString() : '—'}</>
}

export function OverviewView({
  overview, publicFeature, analyticsFrom, analyticsTo, loadingDashboard, boys, girls,
  submissions, features, setAnalyticsFrom, setAnalyticsTo, refreshOverview, loadPeople,
  toggleFeature, setTab,
}) {
  const [showRecentNames, setShowRecentNames] = useState(false)
  const totalRatings = Object.values(overview?.tierCounts || {}).reduce((sum, count) => sum + count, 0)
  const enabledFeatures = features.filter((feature) => feature.enabled).length
  const periodLabel = overview?.range?.from && overview?.range?.to
    ? `${new Date(overview.range.from).toLocaleDateString()} — ${new Date(overview.range.to).toLocaleDateString()}`
    : 'Last 30 days'

  return (
    <section className="overview-workspace">
      <div className="overview-ambient overview-ambient-one" />
      <div className="overview-ambient overview-ambient-two" />
      <header className="overview-hero">
        <div className="overview-hero-copy">
          <span className="overview-kicker">MateRank analytics / Command center</span>
          <h1>Overview</h1>
          <p>Live ranking activity, response volume, tier patterns, and system controls in one animated workspace.</p>
        </div>
        <div className="overview-hero-status">
          <span className={`overview-live-dot${publicFeature.enabled ? ' is-live' : ''}`} />
          <div><small>Public app</small><strong>{publicFeature.enabled ? 'Live' : 'Offline'}</strong></div>
          <button type="button" onClick={() => toggleFeature(publicFeature)}>{publicFeature.enabled ? 'Pause' : 'Launch'}</button>
        </div>
      </header>

      <div className="overview-period-bar">
        <div><span>Current range</span><strong>{periodLabel}</strong></div>
        <form className="overview-range-form" onSubmit={(event) => { refreshOverview(event); loadPeople(1) }}>
          <label><span>From</span><input type="date" value={analyticsFrom} onChange={(event) => setAnalyticsFrom(event.target.value)} /></label>
          <label><span>To</span><input type="date" value={analyticsTo} onChange={(event) => setAnalyticsTo(event.target.value)} /></label>
          <button type="submit" disabled={loadingDashboard}>{loadingDashboard ? 'Refreshing…' : 'Apply range'}</button>
        </form>
      </div>

      <div className="overview-metrics">
        <article className="overview-metric overview-metric-primary">
          <span className="overview-metric-icon">↗</span>
          <div><small>Total submissions</small><strong><AnimatedNumber value={overview?.totals?.submissions} /></strong></div>
          <span className="overview-metric-caption">Within selected range</span><i />
        </article>
        <article className="overview-metric">
          <span className="overview-metric-icon">◎</span>
          <div><small>Unique raters</small><strong><AnimatedNumber value={overview?.totals?.distinctRaterNames} /></strong></div>
          <span className="overview-metric-caption">By display name</span><i />
        </article>
        <article className="overview-metric">
          <span className="overview-metric-icon">✦</span>
          <div><small>Classmate ratings</small><strong><AnimatedNumber value={overview?.totals?.assignments} /></strong></div>
          <span className="overview-metric-caption">Tier assignments</span><i />
        </article>
        <article className="overview-metric">
          <span className="overview-metric-icon">⌁</span>
          <div><small>Managed classmates</small><strong><AnimatedNumber value={boys.length + girls.length} /></strong></div>
          <span className="overview-metric-caption">{boys.length} boys · {girls.length} girls</span><i />
        </article>
      </div>

      <div className="overview-chart-grid">
        <article className="overview-panel overview-activity-panel">
          <div className="overview-panel-heading">
            <div><span>Submission volume</span><h2>Activity over time</h2></div>
            <small><b /> Daily activity</small>
          </div>
          <ActivityChart overview={overview} />
        </article>
        <article className="overview-panel overview-tier-panel">
          <div className="overview-panel-heading">
            <div><span>All assignments</span><h2>Tier distribution</h2></div>
            <small>{totalRatings.toLocaleString()} total</small>
          </div>
          <TierMix counts={overview?.tierCounts} percentages={overview?.tierPercentages} />
          <div className="overview-tier-foot"><span>Ratings in range</span><strong>{totalRatings.toLocaleString()}</strong></div>
        </article>
      </div>

      <div className="overview-bottom-grid">
        <article className="overview-panel overview-recent-panel">
          <div className="overview-panel-heading">
            <div><span>Latest activity</span><h2>Recent submissions</h2></div>
            <div className="overview-recent-actions">
              <button
                type="button"
                className="overview-name-toggle"
                aria-pressed={showRecentNames}
                onClick={() => setShowRecentNames((current) => !current)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {showRecentNames
                    ? <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
                    : <><path d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.2 5.3A10.7 10.7 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-2.1 3M6.6 6.6C3.5 8.5 2 12 2 12s4 7 10 7c1.2 0 2.3-.3 3.3-.7" /></>}
                </svg>
                {showRecentNames ? 'Hide names' : 'Show names'}
              </button>
              <button type="button" onClick={() => setTab('submissions')}>View all <b>→</b></button>
            </div>
          </div>
          <div className="overview-recent-list">
            {submissions.slice(0, 5).map((item, index) => (
              <div className="overview-recent-row" key={item._id} style={{ '--row-delay': `${index * 80}ms` }}>
                <span className="overview-recent-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="overview-recent-avatar">{showRecentNames ? initials(item.rankedBy.name) : '•'}</span>
                <div>
                  <strong>{showRecentNames ? item.rankedBy.name : 'Hidden rater'}</strong>
                  <small>{new Date(item.submittedAt).toLocaleString()}</small>
                </div>
                <span className="overview-recent-pulse" />
              </div>
            ))}
            {!submissions.length && <div className="overview-empty">New submissions will appear here.</div>}
          </div>
        </article>

        <article className="overview-panel overview-feature-panel">
          <div className="overview-panel-heading">
            <div><span>System controls</span><h2>Feature flags</h2></div>
            <button type="button" onClick={() => setTab('features')}>Manage <b>→</b></button>
          </div>
          <div className="overview-feature-summary">
            <span><b>{enabledFeatures}</b> enabled</span><span><b>{features.length - enabledFeatures}</b> disabled</span>
          </div>
          <div className="overview-feature-list">
            {features.map((feature, index) => (
              <div key={feature.key} style={{ '--feature-delay': `${index * 70}ms` }}>
                <span className={feature.enabled ? 'is-enabled' : ''} />
                <strong>{feature.label || feature.key}</strong>
                <small>{feature.enabled ? 'Enabled' : 'Disabled'}</small>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}
