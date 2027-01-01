import './SubmissionsView.css'

export function SubmissionsView({
  submissions, submissionPagination, selectedSubmissionIds, filterName, from, to, loadingSubmissions,
  setFilterName, setFrom, setTo, setSelectedSubmissionIds, refreshSubmissions, showDuplicates,
  compareRater, bulkDeleteSubmissions, exportSelectedSubmissions, exportSubmissions,
  openSubmissionDetail, deleteSubmission,
}) {
  const visibleIds = submissions.map((submission) => submission._id)
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedSubmissionIds.includes(id))
  const selectedOnPage = visibleIds.filter((id) => selectedSubmissionIds.includes(id)).length
  const toggleVisible = () => setSelectedSubmissionIds((current) => allVisibleSelected
    ? current.filter((id) => !visibleIds.includes(id))
    : [...new Set([...current, ...visibleIds])])
  const toggleSubmission = (id, checked) => setSelectedSubmissionIds((current) => checked
    ? [...new Set([...current, id])]
    : current.filter((currentId) => currentId !== id))
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const formatDate = (date) => new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(date))

  return (
    <section className="submissions-page">
      <div className="submissions-hero">
        <div className="submissions-hero-copy">
          <span className="submissions-kicker">Ranking responses</span>
          <h1>Submissions</h1>
          <p>Review rater responses, compare entries, and export clean datasets.</p>
        </div>
        <div className="submissions-total">
          <span>Current results</span>
          <strong>{submissionPagination.totalItems.toLocaleString()}</strong>
          <small>ranking submissions</small>
        </div>
      </div>

      <div className="submission-command-bar">
        <div className="submission-command-primary">
          <button type="button" onClick={showDuplicates}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7V5a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2h-2M7 7h7l4 4v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" /></svg>
            Find duplicates
          </button>
          <button type="button" onClick={compareRater}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h11m0 0-3-3m3 3-3 3M16 17H5m0 0 3 3m-3-3 3-3" /></svg>
            Compare rater
          </button>
        </div>
        <div className="submission-command-secondary">
          <button type="button" disabled={!selectedSubmissionIds.length} onClick={bulkDeleteSubmissions}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" /></svg>
            Delete selected
          </button>
          <button type="button" disabled={!selectedSubmissionIds.length} onClick={exportSelectedSubmissions}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" /></svg>
            Export selected
          </button>
          <button type="button" className="submission-export-all" onClick={exportSubmissions}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" /></svg>
            Export CSV
          </button>
        </div>
      </div>

      <form className="submission-filter-panel" onSubmit={refreshSubmissions}>
        <div className="submission-filter-heading">
          <div><span>Filter workspace</span><strong>Search submissions</strong></div>
          <small>Use name and date range together</small>
        </div>
        <div className="submission-filter-grid">
          <label className="submission-search-field">
            <span>Rater name</span>
            <div>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" /></svg>
              <input value={filterName} onChange={(event) => setFilterName(event.target.value)} placeholder="Search by display name" />
            </div>
          </label>
          <label><span>From</span><input type="datetime-local" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label><span>To</span><input type="datetime-local" value={to} onChange={(event) => setTo(event.target.value)} /></label>
          <button className="submission-filter-button" type="submit" disabled={loadingSubmissions}>
            {loadingSubmissions ? 'Filtering…' : 'Apply filters'}
          </button>
        </div>
      </form>

      <div className="submission-list-toolbar">
        <label className="submission-select-all">
          <input type="checkbox" checked={allVisibleSelected} onChange={toggleVisible} disabled={!submissions.length} />
          <span>{allVisibleSelected ? 'Deselect page' : 'Select page'}</span>
        </label>
        <div>
          {selectedSubmissionIds.length > 0 && <span className="submission-selected-count">{selectedSubmissionIds.length} selected</span>}
          <span>{selectedOnPage} of {submissions.length} visible selected</span>
        </div>
      </div>

      <div className={`submission-card-list${loadingSubmissions ? ' is-loading' : ''}`}>
        {submissions.map((submission) => (
          <article className={`submission-card${selectedSubmissionIds.includes(submission._id) ? ' is-selected' : ''}`} key={submission._id}>
            <div className="submission-card-check">
              <input type="checkbox" checked={selectedSubmissionIds.includes(submission._id)} onChange={(event) => toggleSubmission(submission._id, event.target.checked)} aria-label={`Select ${submission.rankedBy.name}'s submission`} />
            </div>
            <div className="submission-rater">
              <span className="submission-avatar">{initials(submission.rankedBy.name)}</span>
              <div><strong>{submission.rankedBy.name}</strong><time>{formatDate(submission.submittedAt)}</time></div>
            </div>
            <div className="submission-card-meta">
              <span>{submission.assignments.length} assignments</span>
              <small>{submission.rankedBy.email || 'No email provided'}</small>
            </div>
            <div className="submission-card-actions">
              <button type="button" onClick={() => openSubmissionDetail(submission._id)}>View detail</button>
              <button className="submission-delete" type="button" onClick={() => deleteSubmission(submission._id)} aria-label={`Delete ${submission.rankedBy.name}'s submission`}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" /></svg>
              </button>
            </div>
            <div className="submission-assignment-grid">
              {submission.assignments.map((assignment) => (
                <span className={`submission-assignment tier-${assignment.tier}`} key={`${assignment.personName}-${assignment.tier}`}>
                  <b>{assignment.personName}</b><em>{assignment.tier}</em>
                </span>
              ))}
            </div>
          </article>
        ))}
        {!submissions.length && (
          <div className="submission-empty">
            <span>{loadingSubmissions ? '◌' : '⌕'}</span>
            <strong>{loadingSubmissions ? 'Loading submissions' : 'No submissions found'}</strong>
            <small>{loadingSubmissions ? 'Fetching the latest ranking responses…' : 'Try changing your name or date filters.'}</small>
          </div>
        )}
      </div>

      <div className="submission-pagination">
        <span>Page <strong>{submissionPagination.page}</strong> of <strong>{Math.max(1, submissionPagination.totalPages)}</strong></span>
        <div>
          <button type="button" disabled={loadingSubmissions || submissionPagination.page <= 1} onClick={() => refreshSubmissions(undefined, submissionPagination.page - 1)}>← Previous</button>
          <button type="button" disabled={loadingSubmissions || submissionPagination.page >= submissionPagination.totalPages} onClick={() => refreshSubmissions(undefined, submissionPagination.page + 1)}>Next →</button>
        </div>
      </div>
    </section>
  )
}
