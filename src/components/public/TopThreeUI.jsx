import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import './TopThreeUI.css'

const POSITIONS = [
  { position: 1, label: '1st', hint: 'Your #1' },
  { position: 2, label: '2nd', hint: 'Your #2' },
  { position: 3, label: '3rd', hint: 'Your #3' },
]

export function TopThreeUI() {
  const [raterName, setRaterName] = useState('')
  const [names, setNames] = useState([])
  const [slots, setSlots] = useState({ 1: '', 2: '', 3: '' })
  const [slotIds, setSlotIds] = useState({ 1: '', 2: '', 3: '' })
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [loadingRoster, setLoadingRoster] = useState('')
  const [activeGroup, setActiveGroup] = useState('girls')

  const assignName = (name, personId, position = null) => {
    const target = position || [1, 2, 3].find((item) => !slots[item])
    if (!target) return
    setSlots((current) => {
      const next = { ...current }
      Object.keys(next).forEach((key) => {
        if (next[key] === name) next[key] = ''
      })
      next[target] = name
      return next
    })
    setSlotIds((current) => {
      const next = { ...current }
      Object.keys(next).forEach((key) => {
        if (next[key] === personId) next[key] = ''
      })
      next[target] = personId
      return next
    })
  }

  const loadRoster = useCallback(async (group) => {
    setLoadingRoster(group)
    setStatus(`Loading ${group}…`)
    try {
      const result = await api.getRoster(group)
      const rosterNames = (result?.people || []).map((person) => ({
        id: person.id,
        name: person.name,
        source: group,
      })).filter((person) => person.id && person.name)
      setNames((current) => {
        const merged = current.filter((item) => item.source !== group)
        rosterNames.forEach((name) => {
          if (!merged.some((item) => item.name.toLowerCase() === name.name.toLowerCase())) {
            merged.push(name)
          }

        })
        return merged
      })
      setStatus(rosterNames.length
        ? `${rosterNames.length} ${group} names loaded.`
        : `No ${group} names found in the database.`)
    } catch (error) {
      setStatus(error.message || `Could not load ${group}.`)
    } finally {
      setLoadingRoster('')
    }
  }, [])

  useEffect(() => {
    loadRoster('girls')
  }, [loadRoster])

  const save = async () => {
    const name = raterName.trim()
    if (!name) {
      setStatus('Enter your name first.')
      return
    }
    if ([1, 2, 3].some((position) => !slots[position])) {
      setStatus('Add a name to every pyramid slot.')
      return
    }
    setSaving(true)
    setStatus('Saving…')
    try {
      await api.submitTopThree({
        rankedBy: { name },
        topThree: [1, 2, 3].map((position) => ({
          position,
          personName: slots[position],
          personId: slotIds[position],
        })),
      })
      setStatus('Top 3 saved.')
    } catch (error) {
      setStatus(error.message || 'Could not save Top 3.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="top-three-app">
      <section className="top-three-podium-section">
        <h1>Who is your top 3?</h1>
        <ol className="top-three-podium">
          {POSITIONS.map((item) => (
            <li className={`top-three-place place-${item.position}`} key={item.position}
              data-position={item.position}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                const data = event.dataTransfer.getData('application/json') || event.dataTransfer.getData('text/plain')
                try {
                  const person = JSON.parse(data)
                  assignName(person.name, person.id, item.position)
                } catch {
                  assignName(data, '', item.position)
                }
              }}>
              <div className="top-three-slot">
                {slots[item.position] || item.hint}
                {slots[item.position] && (
                  <button type="button" aria-label={`Remove ${slots[item.position]} from position ${item.position}`}
                    onClick={() => {
                      setSlots((current) => ({ ...current, [item.position]: '' }))
                      setSlotIds((current) => ({ ...current, [item.position]: '' }))
                    }}>×</button>
                )}
              </div>
              <div className="top-three-block">{item.position}</div>
            </li>
          ))}
        </ol>
        <div className="top-three-save">
          <label>Your name
            <input value={raterName} maxLength={200} onChange={(event) => setRaterName(event.target.value)} placeholder="Enter your name" />
          </label>
          <button type="button" disabled={saving || !raterName.trim() || [1, 2, 3].some((position) => !slots[position])}
            onClick={save}>
            {saving ? 'Saving…' : [1, 2, 3].some((position) => !slots[position]) ? 'Pick 3 to save' : 'Save my Top 3'}
          </button>
        </div>
        <div className="top-three-status" role="status">{status}</div>
      </section>

      <aside className="top-three-names">
        <div className="top-three-toggle" aria-label="Choose roster">
          {['boys', 'girls'].map((group) => (
            <button type="button" key={group} aria-pressed={activeGroup === group}
              disabled={Boolean(loadingRoster)}
              onClick={() => {
                setActiveGroup(group)
                loadRoster(group)
              }}>
              {group === 'boys' ? 'Boys' : `Girls (${names.filter((item) => item.source === 'girls').length})`}
            </button>
          ))}
        </div>
        <p>Tap a name to fill the next spot, or drag it.</p>
        <div className="top-three-name-list">
          {names.filter((item) =>
            item.source === activeGroup &&
            !Object.values(slots).includes(item.name)
          ).map((item) => (
            <button type="button" key={item.name} draggable
                onDragStart={(event) => event.dataTransfer.setData('application/json', JSON.stringify({ name: item.name, id: item.id }))}
                onClick={() => assignName(item.name, item.id)}>
              {item.name}
            </button>
          ))}
          {!names.some((item) =>
            item.source === activeGroup &&
            !Object.values(slots).includes(item.name)
          ) && (
            <small>{loadingRoster ? 'Loading names…' : 'No names loaded.'}</small>
          )}
        </div>
      </aside>
    </main>
  )
}
