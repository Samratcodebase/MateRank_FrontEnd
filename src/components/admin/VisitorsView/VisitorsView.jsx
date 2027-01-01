import './VisitorsView.css'

export function VisitorsView({ visitors, pagination, loading, loadVisitors }) {
  return (
    <section>
      <header className="admin-page-heading">
        <div><span>Privacy-aware access log</span><h1>Visitors</h1></div>
        <button type="button" onClick={() => loadVisitors(pagination.page)} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
      </header>
      <div className="visitor-table">
        <div className="visitor-table-head"><span>Visited</span><span>Browser / OS</span><span>IP address</span><span>Location</span><span>Permission</span></div>
        {visitors.map((visitor) => (
          <article key={visitor._id}>
            <span>{new Date(visitor.createdAt).toLocaleString()}</span>
            <span><strong>{visitor.browser}{visitor.browserVersion ? ` ${visitor.browserVersion}` : ''}</strong><small>{visitor.os}</small></span>
            <code>{visitor.ip}</code>
            <span>{visitor.locationPermission === 'allowed'
              ? `${visitor.latitude?.toFixed(5)}, ${visitor.longitude?.toFixed(5)}`
              : 'Not recorded'}</span>
            <span className={`visitor-permission ${visitor.locationPermission}`}>{visitor.locationPermission.replace('_', ' ')}</span>
          </article>
        ))}
        {!visitors.length && <div className="empty-state">{loading ? 'Loading visitors…' : 'No visitor records yet.'}</div>}
      </div>
      <div className="visitor-pagination">
        <button type="button" disabled={loading || pagination.page <= 1} onClick={() => loadVisitors(pagination.page - 1)}>Previous</button>
        <span>Page {pagination.page} of {pagination.totalPages || 1} · {pagination.totalItems} visits</span>
        <button type="button" disabled={loading || pagination.page >= pagination.totalPages} onClick={() => loadVisitors(pagination.page + 1)}>Next</button>
      </div>
    </section>
  )
}
