import { useState } from 'react'
import './RostersView.css'

export function RostersView({ boys, girls, rosterDrafts, setRosterDrafts, addPerson, removePerson, editPerson }) {
  const [search, setSearch] = useState({ boys: '', girls: '' })
  const [editingKey, setEditingKey] = useState('')
  const [editValue, setEditValue] = useState('')
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const totalPeople = boys.length + girls.length

  return (
    <section className="roster-workspace">
      <header className="roster-workspace-header">
        <div className="roster-title-block">
          <span>Name management / Rosters</span>
          <h1>Roster workspace</h1>
          <p>Add, search, and manage every name in the Boys and Girls ranking rosters.</p>
        </div>
        <div className="roster-header-metrics">
          <div><small>Total names</small><strong>{totalPeople.toLocaleString()}</strong></div>
          <div><small>Boys</small><strong>{boys.length.toLocaleString()}</strong></div>
          <div><small>Girls</small><strong>{girls.length.toLocaleString()}</strong></div>
        </div>
      </header>

      <div className="roster-workspace-grid">
        {[['boys', boys], ['girls', girls]].map(([group, people]) => {
          const query = search[group].trim().toLowerCase()
          const filteredPeople = query ? people.filter((person) => person.name.toLowerCase().includes(query)) : people
          const label = group === 'boys' ? 'Boys' : 'Girls'

          return (
            <article className={`roster-panel roster-panel-${group}`} key={group}>
              <div className="roster-panel-heading">
                <div className="roster-panel-title">
                  <span className="roster-panel-avatar">{label[0]}</span>
                  <div><span>{label} roster</span><h2>{label} names</h2></div>
                </div>
                <div className="roster-panel-count"><strong>{people.length}</strong><small>names</small></div>
              </div>

              <form className="roster-add-form" onSubmit={(event) => {
                event.preventDefault()
                addPerson(group)
              }}>
                <label>
                  <span>Add a {label.toLowerCase()} name</span>
                  <input value={rosterDrafts[group]} onChange={(event) => setRosterDrafts((current) => ({ ...current, [group]: event.target.value }))} placeholder={`Enter ${label.toLowerCase()} name`} aria-label={`Add ${group} name`} />
                </label>
                <button type="submit" disabled={!rosterDrafts[group].trim()}>
                  <span>+</span> Add name
                </button>
              </form>

              <div className="roster-list-toolbar">
                <label className="roster-search">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" /></svg>
                  <input value={search[group]} onChange={(event) => setSearch((current) => ({ ...current, [group]: event.target.value }))} placeholder={`Search ${label.toLowerCase()} names`} aria-label={`Search ${label.toLowerCase()} names`} />
                </label>
                <span>{query ? `${filteredPeople.length} of ${people.length}` : `${people.length} total`}</span>
              </div>

              <div className="roster-person-list">
                {filteredPeople.map((person) => {
                  const sourceIndex = people.indexOf(person)
                  const editKey = `${group}:${person.id}`
                  const saveEdit = () => {
                    setEditingKey('')
                    editPerson(group, person, editValue)
                  }
                  return (
                    <div className="roster-person-row" key={person.id}>
                      <span className="roster-row-number">{String(sourceIndex + 1).padStart(2, '0')}</span>
                      <span className="roster-person-avatar">{initials(person.name)}</span>
                      {editingKey === editKey ? (
                        <input
                          className="roster-person-edit-input"
                          value={editValue}
                          autoFocus
                          aria-label={`Edit ${person.name}`}
                          onFocus={(event) => event.currentTarget.select()}
                          onChange={(event) => setEditValue(event.target.value)}
                          onBlur={saveEdit}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault()
                              event.currentTarget.blur()
                            }
                            if (event.key === 'Escape') {
                              event.preventDefault()
                              setEditingKey('')
                              setEditValue(person.name)
                            }
                          }}
                        />
                      ) : (
                        <strong
                          className="roster-person-name"
                          title="Click to edit name"
                          onClick={() => {
                            setEditingKey(editKey)
                            setEditValue(person.name)
                          }}
                        >{person.name}</strong>
                      )}
                      <button type="button" onClick={() => removePerson(group, person)} aria-label={`Remove ${person.name}`}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" /></svg>
                      </button>
                    </div>
                  )
                })}
                {!filteredPeople.length && (
                  <div className="roster-list-empty">
                    <span>{query ? '⌕' : '+'}</span>
                    <strong>{query ? 'No matching names' : `No ${label.toLowerCase()} names yet`}</strong>
                    <small>{query ? 'Try a different search term.' : `Add the first name using the form above.`}</small>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
