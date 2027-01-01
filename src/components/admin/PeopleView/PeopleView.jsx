import { useState } from 'react'
import { TIERS } from '../../shared/tierUtils'
import { TierMix } from '../../shared/TierMix'
import './PeopleView.css'

export function PeopleView({
  peopleAnalytics, peoplePagination, peopleSearch, peopleSort, peopleOrder, peopleGender, loadingPeople,
  setPeopleSearch, setPeopleSort, setPeopleOrder, setPeopleGender, loadPeople,
}) {
  const [selectedName, setSelectedName] = useState('')
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const currentPageRatings = peopleAnalytics.reduce((sum, person) => sum + person.totalRatings, 0)
  const sortLabel = peopleSort === 'ratings' ? 'Most ratings' : peopleSort === 'name' ? 'Name' : `${peopleSort} tier count`
  const selectedPerson = peopleAnalytics.find((person) => person.personName === selectedName) || peopleAnalytics[0]
  const selectedRank = selectedPerson
    ? (peoplePagination.page - 1) * peoplePagination.pageSize + peopleAnalytics.indexOf(selectedPerson) + 1
    : 0
  const topTier = selectedPerson
    ? TIERS.reduce((top, tier) => (selectedPerson.tierCounts?.[tier.id] || 0) > (selectedPerson.tierCounts?.[top.id] || -1) ? tier : top, TIERS[0])
    : TIERS[0]

  return (
    <section className="people-workspace">
      <header className="people-workspace-header">
        <div className="people-title-block">
          <span>Classmate analytics / People</span>
          <h1>Rating intelligence</h1>
          <p>Compare classmates, inspect tier patterns, and spot the profiles receiving the strongest response.</p>
        </div>
        <div className="people-header-metrics">
          <div><small>Profiles</small><strong>{peoplePagination.totalItems.toLocaleString()}</strong></div>
          <div><small>Page ratings</small><strong>{currentPageRatings.toLocaleString()}</strong></div>
          <div><small>Current view</small><strong>{sortLabel}</strong></div>
        </div>
      </header>

      <form className="people-control-strip" onSubmit={(event) => { event.preventDefault(); loadPeople(1) }}>
        <label className="people-control-search">
          <span>Search profile</span>
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" /></svg>
            <input value={peopleSearch} onChange={(event) => setPeopleSearch(event.target.value)} placeholder="Type a classmate name…" />
          </div>
        </label>
        <label><span>Rank by</span><select value={peopleSort} onChange={(event) => setPeopleSort(event.target.value)}>
          <option value="ratings">Most ratings</option><option value="name">Name</option>
          {TIERS.map((tier) => <option value={tier.id} key={tier.id}>{tier.id} tier count</option>)}
        </select></label>
        <label><span>Direction</span><select value={peopleOrder} onChange={(event) => setPeopleOrder(event.target.value)}>
          <option value="desc">High → low</option><option value="asc">Low → high</option>
        </select></label>
        <label><span>Gender</span><select value={peopleGender} onChange={(event) => setPeopleGender(event.target.value)}>
          <option value="all">All profiles</option><option value="boys">Boys</option><option value="girls">Girls</option>
        </select></label>
        <button type="submit" disabled={loadingPeople}>{loadingPeople ? 'Updating…' : 'Run analysis'}</button>
      </form>

      <div className="people-analysis-grid">
        <aside className="people-ranking-rail">
          <div className="people-rail-heading">
            <div><span>Ranking rail</span><strong>{peopleAnalytics.length} profiles</strong></div>
            <small>Page {peoplePagination.page}</small>
          </div>
          <div className="people-rail-list">
            {peopleAnalytics.map((person, index) => {
              const rank = (peoplePagination.page - 1) * peoplePagination.pageSize + index + 1
              const personTop = TIERS.reduce((top, tier) => (person.tierCounts?.[tier.id] || 0) > (person.tierCounts?.[top.id] || -1) ? tier : top, TIERS[0])
              return (
                <button type="button" key={person.personName} className={selectedPerson?.personName === person.personName ? 'is-active' : ''} onClick={() => setSelectedName(person.personName)}>
                  <span className="people-rail-rank">{String(rank).padStart(2, '0')}</span>
                  <span className="people-rail-avatar">{initials(person.personName)}</span>
                  <span className="people-rail-name"><strong>{person.personName}</strong><small>{person.totalRatings.toLocaleString()} ratings</small></span>
                  <span className="people-rail-tier" style={{ '--tier-color': personTop.color }}>{personTop.id}</span>
                </button>
              )
            })}
          </div>
          {!peopleAnalytics.length && !loadingPeople && (
            <div className="people-rail-empty"><span>⌕</span><strong>No profiles found</strong><small>Change the search or clear it to show all classmates.</small></div>
          )}
          {loadingPeople && <div className="people-rail-loading">Updating ranking rail…</div>}
        </aside>

        <main className="people-insight-panel">
          {selectedPerson ? (
            <>
              <div className="people-insight-head">
                <div className="people-insight-person">
                  <span className="people-insight-avatar">{initials(selectedPerson.personName)}</span>
                  <div><small>Selected profile · Rank {selectedRank}</small><h2>{selectedPerson.personName}</h2></div>
                </div>
                <span className="people-insight-top-tier" style={{ '--tier-color': topTier.color }}>
                  <small>Top tier</small><strong>{topTier.id}</strong>
                </span>
              </div>

              <div className="people-insight-stats">
                <div><small>Total ratings</small><strong>{selectedPerson.totalRatings.toLocaleString()}</strong><span>Across every tier</span></div>
                <div><small>Top tier count</small><strong>{(selectedPerson.tierCounts?.[topTier.id] || 0).toLocaleString()}</strong><span>{topTier.label} tier assignments</span></div>
                <div><small>Page position</small><strong>#{selectedRank}</strong><span>In current ranking</span></div>
              </div>

              <div className="people-tier-analysis">
                <div className="people-tier-analysis-title">
                  <div><span>Tier fingerprint</span><h3>How this profile is rated</h3></div>
                  <small>{selectedPerson.totalRatings.toLocaleString()} total assignments</small>
                </div>
                <TierMix counts={selectedPerson.tierCounts} percentages={selectedPerson.tierPercentages} />
              </div>

              <div className="people-tier-breakdown">
                {TIERS.map((tier) => (
                  <div key={tier.id} className={tier.id === topTier.id ? 'is-top' : ''}>
                    <span style={{ '--tier-color': tier.color }}>{tier.id}</span>
                    <div><strong>{(selectedPerson.tierCounts?.[tier.id] || 0).toLocaleString()}</strong><small>{(selectedPerson.tierPercentages?.[tier.id] || 0).toFixed(1)}%</small></div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="people-insight-empty">
              <span>⌕</span><strong>Select a profile to inspect</strong>
              <small>Choose a classmate from the ranking rail to view their complete tier fingerprint.</small>
            </div>
          )}
        </main>
      </div>

      <div className="people-workspace-pagination">
        <span>Page <strong>{peoplePagination.page}</strong> of <strong>{Math.max(1, peoplePagination.totalPages)}</strong></span>
        <div>
          <button type="button" disabled={loadingPeople || peoplePagination.page <= 1} onClick={() => loadPeople(peoplePagination.page - 1)}>← Previous page</button>
          <button type="button" disabled={loadingPeople || peoplePagination.page >= peoplePagination.totalPages} onClick={() => loadPeople(peoplePagination.page + 1)}>Next page →</button>
        </div>
      </div>
    </section>
  )
}
