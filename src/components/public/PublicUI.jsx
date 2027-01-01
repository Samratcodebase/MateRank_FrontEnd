import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import { TIERS, getErrorMessage, createId } from '../shared/tierUtils'
import { PersonCard } from '../shared/PersonCard'

const LEGACY_DRAFT_STORAGE_KEY = 'materank-public-draft-v1'
const DRAFT_CREDENTIAL_STORAGE_KEY = 'materank-ranking-draft-credential-v1'
const DRAFT_FEATURE_KEY = 'materank.ranking-draft-saving'
const PRESETS_FEATURE_KEY = 'presets.load'
const SUBMIT_FEATURE_KEY = 'ranking.submit'
const DEFAULT_TITLE = 'My People Ranking'
const VISITOR_ID_KEY = 'materank-visitor-id-v1'
const VISITOR_PROMPT_KEY = 'materank-visitor-prompt-v1'

function readLegacyDraft() {
  try {
    const saved = window.localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY)
    if (!saved) return { draft: null, error: '' }

    const value = JSON.parse(saved)
    if (!value || value.version !== 1 || !Array.isArray(value.people)) {
      return { draft: null, error: 'A saved draft could not be restored.' }
    }

    const people = value.people.filter((person) =>
      person &&
      typeof person.id === 'string' &&
      typeof person.name === 'string' &&
      (person.tier === null || TIERS.some((tier) => tier.id === person.tier)),
    ).map((person) => ({
      id: person.id,
      name: person.name,
      image: '',
      tier: person.tier,
    }))

    return {
      draft: {
        title: typeof value.title === 'string' ? value.title : DEFAULT_TITLE,
        people,
        studentName: typeof value.studentName === 'string' ? value.studentName : '',
        personName: typeof value.personName === 'string' ? value.personName : '',
      },
      error: '',
    }
  } catch {
    return { draft: null, error: 'A saved draft could not be read in this browser.' }
  }
}

function readDraftCredential() {
  const saved = window.localStorage.getItem(DRAFT_CREDENTIAL_STORAGE_KEY)
  if (!saved) return null

  let credential
  try {
    credential = JSON.parse(saved)
  } catch {
    window.localStorage.removeItem(DRAFT_CREDENTIAL_STORAGE_KEY)
    return null
  }
  if (typeof credential?.id !== 'string' || !credential.id ||
    typeof credential?.accessToken !== 'string' || !credential.accessToken) {
    window.localStorage.removeItem(DRAFT_CREDENTIAL_STORAGE_KEY)
    return null
  }
  return credential
}

function hasDraftContent(draft) {
  return draft.people.length > 0 ||
    draft.title !== DEFAULT_TITLE ||
    Boolean(draft.personName) ||
    Boolean(draft.studentName)
}

export function PublicUI() {
  const [publicAccess, setPublicAccess] = useState('checking')
  const [accessAttempt, setAccessAttempt] = useState(0)
  const [title, setTitle] = useState(DEFAULT_TITLE)
  const [people, setPeople] = useState([])
  const [personName, setPersonName] = useState('')
  const [studentName, setStudentName] = useState('')
  const [toast, setToast] = useState('')
  const [draftFeature, setDraftFeature] = useState('checking')
  const [presetFeature, setPresetFeature] = useState('checking')
  const [submitFeature, setSubmitFeature] = useState('checking')
  const [draftReady, setDraftReady] = useState(false)
  const [draftRetry, setDraftRetry] = useState(0)
  const [draftStatus, setDraftStatus] = useState('')
  const [loadingRoster, setLoadingRoster] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [locationPrompt, setLocationPrompt] = useState(false)
  const visitorIdRef = useRef('')
  const visitorRecordPromiseRef = useRef(Promise.resolve(null))
  const submittedRef = useRef(false)
  const submittingRef = useRef(false)
  const draftCredentialRef = useRef(null)
  const draftSaveQueueRef = useRef(Promise.resolve())
  const touchRef = useRef({ card: null, id: null, pointerId: null, startX: 0, startY: 0, moved: false })
  const configRef = useRef(null)

  useEffect(() => {
    const savedId = window.sessionStorage.getItem(VISITOR_ID_KEY)
    if (savedId) {
      visitorIdRef.current = savedId
      if (!window.sessionStorage.getItem(VISITOR_PROMPT_KEY)) setLocationPrompt(true)
      return
    }
    setLocationPrompt(true)
    visitorRecordPromiseRef.current = api.recordVisitor({ locationPermission: 'not_requested' })
      .then((result) => {
        window.sessionStorage.setItem(VISITOR_ID_KEY, result.id)
        visitorIdRef.current = result.id
        return result.id
      })
      .catch((error) => {
        setToast(getErrorMessage(error))
        return null
      })
  }, [])

  const finishVisitorLog = async (locationPermission, location = null) => {
    const id = visitorIdRef.current || await visitorRecordPromiseRef.current
    if (!id) {
      setLocationPrompt(false)
      return
    }
    try {
      await api.updateVisitorLocation(id, {
        locationPermission,
        ...(location || {}),
      })
      setLocationPrompt(false)
      window.sessionStorage.setItem(VISITOR_PROMPT_KEY, '1')
    } catch (error) {
      setToast(getErrorMessage(error))
      setLocationPrompt(false)
    }
  }

  const allowLocation = () => {
    if (!navigator.geolocation) {
      void finishVisitorLog('denied')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        void finishVisitorLog('allowed', {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
        })
      },
      () => void finishVisitorLog('denied'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  const notNow = () => {
    window.sessionStorage.setItem(VISITOR_PROMPT_KEY, '1')
    setLocationPrompt(false)
  }

  useEffect(() => {
    let active = true
    let hasConfig = Boolean(configRef.current)
    const loadConfig = async () => {
      try {
        const config = await api.getPublicConfig()
        const enabled = config?.features?.[DRAFT_FEATURE_KEY]
        const presetsEnabled = config?.features?.[PRESETS_FEATURE_KEY]
        const submitEnabled = config?.features?.[SUBMIT_FEATURE_KEY]
        if (typeof enabled !== 'boolean' || typeof presetsEnabled !== 'boolean' || typeof submitEnabled !== 'boolean') {
          throw new Error('Backend configuration is missing feature settings')
        }
        if (!active) return
        const previous = configRef.current
        const current = { enabled, presetsEnabled, submitEnabled }
        configRef.current = current
        hasConfig = true
        setDraftFeature(enabled ? 'enabled' : 'disabled')
        setPresetFeature(presetsEnabled ? 'enabled' : 'disabled')
        setSubmitFeature(submitEnabled ? 'enabled' : 'disabled')
        if (!previous || previous.enabled !== enabled) {
          setDraftReady(!enabled)
          setDraftStatus(enabled ? 'Checking for a saved ranking…' : 'Backend ranking saves are turned off')
        }
      } catch (error) {
        if (!active) return
        if (!hasConfig) {
          setDraftFeature('error')
          setPresetFeature('error')
          setSubmitFeature('error')
          const message = getErrorMessage(error)
          setDraftStatus(`Could not check backend save settings: ${message}`)
          setToast(message)
        }
      }
    }
    void loadConfig()
    const interval = window.setInterval(() => void loadConfig(), 5000)
    const refreshOnFocus = () => void loadConfig()
    const refreshOnVisibility = () => {
      if (document.visibilityState === 'visible') void loadConfig()
    }
    window.addEventListener('focus', refreshOnFocus)
    document.addEventListener('visibilitychange', refreshOnVisibility)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshOnFocus)
      document.removeEventListener('visibilitychange', refreshOnVisibility)
    }
  }, [draftRetry])

  useEffect(() => {
    if (draftFeature === 'checking') return undefined
    if (draftFeature !== 'enabled') return undefined

    let active = true
    const restoreDraft = async () => {
      try {
        const credential = readDraftCredential()
        if (credential) {
          draftCredentialRef.current = credential
          const result = await api.getRankingDraft(credential.id, credential.accessToken)
          if (!active) return
          if (result?.draft) {
            setTitle(result.draft.title || DEFAULT_TITLE)
            setPeople(result.draft.people || [])
            setPersonName(result.draft.personName || '')
            setStudentName(result.draft.studentName || '')
            submittedRef.current = false
            setDraftStatus('Ranking restored from backend')
          }
          setDraftReady(true)
          return
        }

        const legacy = readLegacyDraft()
        if (legacy.draft) {
          setTitle(legacy.draft.title)
          setPeople(legacy.draft.people)
          setPersonName(legacy.draft.personName)
          setStudentName(legacy.draft.studentName)
          setDraftStatus('Moving saved ranking to backend…')
        } else {
          setDraftStatus(legacy.error || 'Backend draft saving is ready')
        }
        setDraftReady(true)
      } catch (error) {
        if (!active) return
        if (error.status === 404) {
          try {
            window.localStorage.removeItem(DRAFT_CREDENTIAL_STORAGE_KEY)
            draftCredentialRef.current = null
            const legacy = readLegacyDraft()
            if (legacy.draft) {
              setTitle(legacy.draft.title)
              setPeople(legacy.draft.people)
              setPersonName(legacy.draft.personName)
              setStudentName(legacy.draft.studentName)
            }
            setDraftReady(true)
            setDraftStatus(legacy.error || 'Backend draft saving is ready')
            return
          } catch (storageError) {
            setDraftStatus(`Could not access saved draft credentials: ${getErrorMessage(storageError)}`)
            return
          }
        }
        setDraftStatus(`Could not restore ranking from backend: ${getErrorMessage(error)}`)
        setToast(getErrorMessage(error))
      }
    }
    restoreDraft()
    return () => { active = false }
  }, [draftFeature, draftRetry])

  useEffect(() => {
    if (draftFeature !== 'enabled' || !draftReady) return undefined
    const draft = {
      title,
      people: people.map(({ id, name, tier }) => ({ id, name, tier })),
      personName,
      studentName,
    }
    if (!hasDraftContent(draft)) return undefined

    const timeout = window.setTimeout(() => {
      setDraftStatus('Saving ranking to backend…')
      draftSaveQueueRef.current = draftSaveQueueRef.current
        .catch(() => {})
        .then(async () => {
          let credential = draftCredentialRef.current
          if (credential) {
            try {
              await api.updateRankingDraft(credential.id, credential.accessToken, draft)
            } catch (error) {
              if (error.status !== 404) throw error
              window.localStorage.removeItem(DRAFT_CREDENTIAL_STORAGE_KEY)
              draftCredentialRef.current = null
              credential = null
            }
          }
          if (!credential) {
            const created = await api.createRankingDraft(draft)
            if (!created?.id || !created?.accessToken) {
              throw new Error('Backend did not return ranking draft credentials')
            }
            credential = { id: created.id, accessToken: created.accessToken }
            draftCredentialRef.current = credential
            window.localStorage.setItem(DRAFT_CREDENTIAL_STORAGE_KEY, JSON.stringify(credential))
            window.localStorage.removeItem(LEGACY_DRAFT_STORAGE_KEY)
          }
          setDraftStatus('Ranking saved to backend')
        })
        .catch((error) => {
          if (error.code === 'FEATURE_DISABLED') setDraftFeature('disabled')
          const message = getErrorMessage(error)
          setDraftStatus(`Could not save ranking to backend: ${message}`)
          setToast(message)
        })
    }, 400)
    return () => window.clearTimeout(timeout)
  }, [draftFeature, draftReady, title, people, personName, studentName])

  useEffect(() => {
    let active = true
    api.listRankings()
      .then(() => {
        if (active) setPublicAccess('available')
      })
      .catch((error) => {
        if (!active) return
        setPublicAccess(error.code === 'APP_UNAVAILABLE' || error.code === 'FEATURE_DISABLED' ? 'disabled' : 'error')
        setToast(getErrorMessage(error))
      })
    return () => { active = false }
  }, [accessAttempt])

  useEffect(() => {
    document.title = publicAccess === 'available' ? 'MateRank' : 'Site unavailable'
  }, [publicAccess])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    const move = (event) => {
      const touch = touchRef.current
      if (!touch.card || event.pointerId !== touch.pointerId) return
      if (Math.hypot(event.clientX - touch.startX, event.clientY - touch.startY) > 9) {
        touch.moved = true
        touch.card.classList.add('dragging')
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-tier]')
        document.querySelectorAll('.over').forEach((element) => element.classList.toggle('over', element === target))
      }
    }
    const up = (event) => {
      const touch = touchRef.current
      if (!touch.card || event.pointerId !== touch.pointerId) return
      if (touch.moved) {
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-tier]')
        if (target) {
          const tier = target.dataset.tier === 'unranked' ? null : target.dataset.tier
          setPeople((current) => current.map((person) => person.id === touch.id ? { ...person, tier } : person))
        }
      }
      document.querySelectorAll('.over,.dragging').forEach((element) => element.classList.remove('over', 'dragging'))
      touchRef.current = { card: null, id: null, pointerId: null, startX: 0, startY: 0, moved: false }
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', up)
    return () => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', up)
    }
  }, [])

  const loadRoster = async (group) => {
    if (presetFeature === 'disabled') {
      setToast('Feature unavailable. Ask an admin to turn on Load Roster Presets.')
      return
    }
    if (presetFeature === 'error') {
      setToast('Could not check Load Roster Presets. Retry sync.')
      return
    }
    if (presetFeature !== 'enabled') return
    setLoadingRoster(group)
    try {
      const result = await api.getRoster(group)
      const rosterPeople = result?.people || []
      submittedRef.current = false
      setPeople(rosterPeople.map((person) => ({
        id: createId(person),
        name: person.name,
        image: '',
        tier: null,
      })))
      setToast(rosterPeople.length
        ? `${group === 'both' ? 'Both groups' : group[0].toUpperCase() + group.slice(1)} loaded`
        : `No ${group === 'both' ? 'roster names' : `${group} names`} configured. Add names in Admin.`)
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingRoster('')
    }
  }

  const submitRanking = useCallback(async (automatic = false, nameOverride = '') => {
    if (submitFeature !== 'enabled') return
    if (submittedRef.current || submittingRef.current) return
    const name = (nameOverride || studentName).trim()
    if (!name) {
      if (!automatic) setToast('Enter your name')
      return
    }
    const assignments = people.filter((person) => person.tier).map((person) => ({
      personName: person.name,
      tier: person.tier,
    }))
    if (!people.length) {
      if (!automatic) setToast('Load a roster first')
      return
    }
    if (assignments.length !== people.length) {
      if (!automatic) setToast(`Rank ${people.length - assignments.length} remaining people`)
      return
    }
    submittingRef.current = true
    setSubmitting(true)
    try {
      await api.submitRanking({ rankedBy: { name }, assignments })
      submittedRef.current = true
      setToast('Ranking submitted')
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }, [people, studentName, submitFeature])

  const setTier = (id, tier) => {
    const currentPerson = people.find((person) => person.id === id)
    if (!currentPerson || currentPerson.tier === tier) return
    const wasIncomplete = people.some((person) => !person.tier)
    const next = people.map((person) => person.id === id ? { ...person, tier } : person)
    submittedRef.current = false
    setPeople(next)
    if (wasIncomplete && next.length && next.every((person) => person.tier) && studentName.trim()) {
      window.setTimeout(() => submitRanking(true), 0)
    }
  }

  const addPerson = () => {
    const name = personName.trim()
    if (!name) return
    submittedRef.current = false
    setPeople((current) => [...current, { id: crypto.randomUUID?.() || `${name}-${Date.now()}`, name, image: '', tier: null }])
    setPersonName('')
  }

  const removePerson = (id) => {
    submittedRef.current = false
    setPeople((current) => current.filter((person) => person.id !== id))
  }

  const reset = () => {
    submittedRef.current = false
    setPeople((current) => current.map((person) => ({ ...person, tier: null })))
  }

  const hasCurrentDraft = hasDraftContent({ title, people, personName, studentName })
  const rankedCount = people.filter((person) => person.tier).length
  const toastElement = <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>

  if (publicAccess !== 'available') {
    return (
      <main className="public-access-page">
        <section className="public-access-card">
          <h1>{publicAccess === 'checking' ? 'Checking availability' : 'Site unavailable'}</h1>
          <p>
            {publicAccess === 'checking'
              ? 'Please wait while availability is being checked.'
              : publicAccess === 'disabled'
                ? 'This site is temporarily unavailable. Please try again later.'
                : 'This site could not be loaded. Please try again.'}
          </p>
          {publicAccess === 'checking' ? <div className="access-spinner" aria-label="Loading" /> : (
            <button type="button" className="primary" onClick={() => {
              setPublicAccess('checking')
              setAccessAttempt((attempt) => attempt + 1)
            }}>Try again</button>
          )}
        </section>
        {locationPrompt && (
          <div className="location-consent-backdrop">
            <section className="location-consent-card" role="dialog" aria-modal="true" aria-labelledby="location-consent-title">
              <h2 id="location-consent-title">Share your location?</h2>
              <p>MateRank can log your browser and IP address. If you allow location, your approximate coordinates will also be saved for the admin dashboard.</p>
              <div><button type="button" onClick={allowLocation}>Allow location</button><button type="button" onClick={notNow}>Not now</button></div>
            </section>
          </div>
        )}
        {toastElement}
      </main>
    )
  }

  if (draftFeature === 'checking' || (draftFeature === 'enabled' && !draftReady)) {
    return (
      <main className="public-access-page">
        <section className="public-access-card">
          <h1>Preparing your ranking</h1>
          <p>{draftStatus || 'Checking backend ranking storage.'}</p>
          {draftStatus.startsWith('Could not') && (
            <button type="button" className="primary" onClick={() => setDraftRetry((attempt) => attempt + 1)}>
              Retry
            </button>
          )}
        </section>
        {locationPrompt && (
          <div className="location-consent-backdrop">
            <section className="location-consent-card" role="dialog" aria-modal="true" aria-labelledby="location-consent-title">
              <h2 id="location-consent-title">Share your location?</h2>
              <p>MateRank can log your browser and IP address. If you allow location, your approximate coordinates will also be saved for the admin dashboard.</p>
              <div><button type="button" onClick={allowLocation}>Allow location</button><button type="button" onClick={notNow}>Not now</button></div>
            </section>
          </div>
        )}
        {toastElement}
      </main>
    )
  }

  return (
    <main className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">T</div>
          <div><div className="eyebrow">Build your ranking</div><h1>MateRank</h1></div>
        </div>
        <div className="top-actions">
          <button className="ghost" type="button" onClick={reset}>Reset list</button>
          <button type="button" onClick={() => window.print()}>Export PNG</button>
          <button className="primary" type="button" onClick={async () => {
            await navigator.clipboard?.writeText(JSON.stringify({ title, people }, null, 2)).catch(() => {})
            setToast('Ranking copied')
          }}>Share / Copy</button>
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">Your tier list</div>
          <h2><input className="list-title" value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Tier list title" /></h2>
          <p>Add people, then drag them into the tier where they belong.</p>
        </div>
        <div className="stats"><span><strong>{people.length}</strong> people</span><span><strong>{rankedCount}</strong> ranked</span></div>
      </section>

      <section className="panel">
        <div className="editor">
          <div className="add-fields">
            <input id="personName" maxLength={200} value={personName} onChange={(event) => setPersonName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addPerson()} placeholder="Enter a person's name…" aria-label="Person name" />
            <button className="primary" type="button" onClick={addPerson}>＋ Add person</button>
            <div className="roster-actions">
              <button type="button" disabled={presetFeature === 'checking' || Boolean(loadingRoster)} onClick={() => loadRoster('both')}>
                {loadingRoster === 'both' ? 'Loading…' : 'Load Both'}
              </button>
              <button type="button" disabled={presetFeature === 'checking' || Boolean(loadingRoster)} onClick={() => loadRoster('boys')}>
                {loadingRoster === 'boys' ? 'Loading…' : 'Load Boys'}
              </button>
              <button type="button" disabled={presetFeature === 'checking' || Boolean(loadingRoster)} onClick={() => loadRoster('girls')}>
                {loadingRoster === 'girls' ? 'Loading…' : 'Load Girls'}
              </button>
            </div>
          </div>
        </div>

        <div className="tier-list">
          {TIERS.map((tier) => (
            <div className="tier" data-tier={tier.id} key={tier.id}
              onDragOver={(event) => { event.preventDefault(); document.querySelectorAll('.over').forEach((element) => element.classList.remove('over')); event.currentTarget.classList.add('over') }}
              onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData('text/plain'); if (id) setTier(id, tier.id) }}>
              <div className="tier-label" style={{ background: tier.color }}>{tier.label}<small>{tier.sub}</small></div>
              <div className="tier-content">
                {people.filter((person) => person.tier === tier.id).map((person) => (
                  <PersonCard key={person.id} person={person} onRemove={removePerson}
                    onPointerStart={(event, id) => {
                      if (event.pointerType === 'mouse') return
                      touchRef.current = { card: event.currentTarget, id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false }
                    }} />
                ))}
                {!people.some((person) => person.tier === tier.id) && <span className="empty">Drop people here</span>}
              </div>
            </div>
          ))}
        </div>

        <div className="subhead"><h3>Unranked people</h3><span>Drag these into a tier</span></div>
        <div className="unranked" data-tier="unranked"
          onDragOver={(event) => { event.preventDefault(); document.querySelectorAll('.over').forEach((element) => element.classList.remove('over')); event.currentTarget.classList.add('over') }}
          onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData('text/plain'); if (id) setTier(id, null) }}>
          {people.filter((person) => !person.tier).map((person) => (
            <PersonCard key={person.id} person={person} onRemove={removePerson}
              onPointerStart={(event, id) => {
                if (event.pointerType === 'mouse') return
                touchRef.current = { card: event.currentTarget, id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false }
              }} />
          ))}
          {!people.some((person) => !person.tier) && <span className="empty">New people will appear here.</span>}
        </div>

        <div className="submit-bar">
          <label><span>Who’s ranking the squad?</span><input id="studentName" value={studentName} maxLength={200} onChange={(event) => {
            submittedRef.current = false
            setStudentName(event.target.value)
          }} placeholder="Drop your name" /></label>
          <button className="primary" type="button" disabled={submitFeature !== 'enabled' || submitting} onClick={() => submitRanking(false)}>{submitting ? 'Submitting…' : 'Submit ranking'}</button>
        </div>
        <div className="hint">Tip: On desktop, drag a person between rows. On touch screens, press and hold a person, then drag it to a tier.</div>
      </section>
      <div className="footer">
        MateRank · {draftStatus || 'Backend ranking saves are enabled'}
        {((draftFeature === 'error' && !hasCurrentDraft) || (draftFeature === 'enabled' && !draftReady)) && (
          <button type="button" onClick={() => setDraftRetry((attempt) => attempt + 1)}>Retry sync</button>
        )}
      </div>
      {toastElement}
      {locationPrompt && (
        <div className="location-consent-backdrop">
          <section className="location-consent-card" role="dialog" aria-modal="true" aria-labelledby="location-consent-title">
            <h2 id="location-consent-title">Share your location?</h2>
            <p>MateRank can log your browser and IP address. If you allow location, your approximate coordinates will also be saved for the admin dashboard.</p>
            <div><button type="button" onClick={allowLocation}>Allow location</button><button type="button" onClick={notNow}>Not now</button></div>
          </section>
        </div>
      )}
    </main>
  )
}

