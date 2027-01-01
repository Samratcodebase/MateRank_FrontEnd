import { useRef, useState } from 'react'
import './TopThreeView.css'

export function TopThreeView({ data }) {
  const [selectedPersonName, setSelectedPersonName] = useState('')
  const [groupFilter, setGroupFilter] = useState('all')
  const [nameSearch, setNameSearch] = useState('')
  const detailRef = useRef(null)
  const raters = data?.raters || []
  const topThree = data?.topThree || []
  const rosterPeople = data?.people || []
  const normalizedSearch = nameSearch.trim().toLocaleLowerCase()
  const filteredPeople = rosterPeople.filter((person) =>
    (groupFilter === 'all' || person.group === groupFilter) &&
    person.name.toLocaleLowerCase().includes(normalizedSearch)
  )
  const selectedPerson = filteredPeople.find((person) => person.name === selectedPersonName) || filteredPeople[0]
  const selectedRater = raters.find((rater) =>
    rater.name.trim().toLocaleLowerCase() === selectedPerson?.name?.trim().toLocaleLowerCase()
  )
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const selectPerson = (name) => {
    setSelectedPersonName(name)
    if (window.matchMedia('(max-width:700px)').matches) {
      window.setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
    }
  }

  return (
    <section className="top-three-admin">
      <header>
        <span>Who Is Your Top Three / Analytics</span>
        <h1>Top Three dashboard</h1>
        <p>Overall winners and every roster person with their first, second, and third-place selections.</p>
      </header>
      <div className="top-three-admin-metrics">
        <div><small>Top Three submissions</small><strong>{data?.totals?.submissions?.toLocaleString() || 0}</strong></div>
        <div><small>Selections</small><strong>{data?.totals?.selections?.toLocaleString() || 0}</strong></div>
        <div><small>Roster people</small><strong>{data?.totals?.rosterPeople?.toLocaleString() || 0}</strong></div>
      </div>
      <section className="top-three-rater-workspace">
        <aside className="top-three-rater-list">
          <h2>All roster names</h2>
          <p>Click a name to see their latest Top 3.</p>
          <div className="top-three-group-filter" aria-label="Filter roster names">
            {['all', 'boys', 'girls'].map((group) => (
              <button type="button" key={group} aria-pressed={groupFilter === group}
                onClick={() => {
                  setGroupFilter(group)
                  setSelectedPersonName('')
                }}>
                {group === 'all' ? 'All' : group === 'boys' ? 'Boys' : 'Girls'}
              </button>
            ))}
          </div>
          <label className="top-three-name-search">
            <span>Search names</span>
            <input type="search" value={nameSearch} placeholder="Type a name..."
              onChange={(event) => setNameSearch(event.target.value)} />
          </label>
          <div className="top-three-rater-rail">
          {filteredPeople.map((person, index) => {
            const rater = raters.find((item) =>
              item.name.trim().toLocaleLowerCase() === person.name.trim().toLocaleLowerCase()
            )
            return (
            <button type="button" key={person.id || person.name} className={selectedPerson?.name === person.name ? 'active' : ''}
              onClick={() => selectPerson(person.name)}>
              <span className="top-three-rater-rank">{String(index + 1).padStart(2, '0')}</span>
              <span className="top-three-rater-avatar">{initials(person.name)}</span>
              <span className="top-three-rater-name"><strong>{person.name}</strong><small>{rater ? `${rater.submissions} submission${rater.submissions === 1 ? '' : 's'}` : 'Not submitted yet'}</small></span>
              <span className="top-three-rater-arrow">›</span>
            </button>
            )
          })}
          {!filteredPeople.length && <small>No matching roster names found.</small>}
          </div>
        </aside>
        <article ref={detailRef} className="top-three-rater-detail"
          key={`${selectedPerson?.name || 'empty'}-${selectedRater?.submittedAt || 'none'}`}>
          {selectedPerson && selectedRater ? (
            <>
              <div className="top-three-rater-heading">
                <div className="top-three-rater-detail-avatar">{initials(selectedPerson.name)}</div>
                <div><span>Latest Top 3 for</span><h2>{selectedPerson.name}</h2><small>Submitted {new Date(selectedRater.submittedAt).toLocaleString()}</small></div>
              </div>
              <div className="top-three-rater-podium"
                key={`${selectedPerson.name}-${selectedRater.submittedAt}`}>
                {selectedRater.topThree.map((item) => (
                  <div key={item.position} className={`top-three-rater-place place-${item.position}`}
                    style={{ '--top-three-place-delay': `${(item.position - 1) * 120}ms` }}>
                    <span>{item.position}</span>
                    <strong>{item.personName}</strong>
                    <small>{item.group}</small>
                  </div>
                ))}
              </div>
            </>
          ) : selectedPerson ? (
            <div className="top-three-rater-empty">
              <span>⌕</span>
              <strong>{selectedPerson.name} has not submitted yet</strong>
              <small>This roster name does not have a matching Top Three rater submission.</small>
            </div>
          ) : <p>Select a roster name to view their Top 3.</p>}
        </article>
      </section>
      <article className="top-three-admin-winners">
        <h2>Overall Top 3</h2>
        <div>
          {topThree.map((person, index) => (
            <div key={person.id || person.name} style={{ '--top-three-winner-delay': `${index * 110}ms` }}>
              <span>{index + 1}</span>
              <strong>{person.name}</strong>
              <small>{person.first} first · {person.second} second · {person.third} third · {person.points} points</small>
            </div>
          ))}
          {!topThree.length && <p>No Top Three submissions yet.</p>}
        </div>
      </article>
    </section>
  )
}
