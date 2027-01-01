import './SubmissionModal.css'

export function SubmissionModal({ detail, editJson, setEditJson, saveEdit, close }) {
  if (!detail) return null
  return (
    <div className="submission-modal-backdrop" onClick={close}>
      <div className="submission-modal" onClick={(event) => event.stopPropagation()}>
        <div className="submission-modal-head"><h2>Submission detail</h2><button type="button" onClick={close}>×</button></div>
        <textarea value={editJson} onChange={(event) => setEditJson(event.target.value)} aria-label="Submission JSON" />
        <div className="submission-modal-actions"><button type="button" onClick={saveEdit}>Save changes</button><button type="button" onClick={close}>Cancel</button></div>
      </div>
    </div>
  )
}
