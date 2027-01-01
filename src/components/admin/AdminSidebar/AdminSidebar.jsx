import './AdminSidebar.css'

export function AdminSidebar({ tab, setTab, serverStats, refreshServerStats, logout }) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-brand"><div className="brand-mark">M</div><div><strong>MateRank</strong><span>Admin</span></div></div>
      <nav>
        {['overview', 'server stats', 'operations', 'logs', 'people', 'submissions', 'visitors', 'rosters', 'features'].map((item) => (
          <button key={item} type="button" className={tab === item ? 'active' : ''} onClick={() => {
            setTab(item)
            if (item === 'server stats' && !serverStats) refreshServerStats()
          }}>
            {item === 'people' ? 'Classmates' : item === 'operations' ? 'Operations Center' : item === 'logs' ? 'System Logs' : item}
          </button>
        ))}
      </nav>
      <button className="logout-button" type="button" onClick={logout}>Sign out</button>
    </aside>
  )
}
