import { useEffect, useState } from 'react'
import './AdminSidebar.css'

export function AdminSidebar({ tab, setTab, serverStats, refreshServerStats, logout }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const tabs = ['overview', 'top three', 'server stats', 'operations', 'logs', 'people', 'submissions', 'visitors', 'rosters', 'features']
  const labels = {
    people: 'Classmates',
    operations: 'Operations Center',
    logs: 'System Logs',
  }
  const activeLabel = labels[tab] || tab

  useEffect(() => {
    if (!menuOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  const selectTab = (item) => {
    setTab(item)
    setMenuOpen(false)
    if (item === 'server stats' && !serverStats) refreshServerStats()
  }

  return (
    <>
      <header className="admin-mobile-header">
        <div className="admin-mobile-brand"><div className="brand-mark">M</div><div><strong>MateRank</strong><span>{activeLabel}</span></div></div>
        <button type="button" className="admin-menu-button" aria-label="Open admin menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
          <span /><span /><span />
        </button>
      </header>
      <button type="button" aria-label="Close admin menu" className={`admin-menu-backdrop${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`admin-sidebar${menuOpen ? ' open' : ''}`} aria-label="Admin navigation">
        <div className="admin-drawer-head">
          <div className="admin-brand"><div className="brand-mark">M</div><div><strong>MateRank</strong><span>Admin</span></div></div>
          <button type="button" className="admin-drawer-close" aria-label="Close admin menu" onClick={() => setMenuOpen(false)}>×</button>
        </div>
        <nav>
          {tabs.map((item) => (
            <button key={item} type="button" className={tab === item ? 'active' : ''} aria-current={tab === item ? 'page' : undefined} onClick={() => selectTab(item)}>
              {labels[item] || item}
            </button>
          ))}
        </nav>
        <button className="logout-button" type="button" onClick={logout}>Sign out</button>
      </aside>
    </>
  )
}
