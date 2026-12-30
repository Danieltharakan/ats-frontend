import { useState } from 'react';
import api, { errMsg } from '../api';
import { Alert, FieldError, Modal } from '../components/ui';
import { hasErrors, validateFiles } from '../utils/validation';

// Used for first submission and for resubmission.
export default function UploadModal({ task, resubmit, onClose, onDone }) {
  const [files, setFiles] = useState([]);
  const [note, setNote] = useState('');
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = note.trim();
    const errs = {
      files: validateFiles(files) || (!files.length && !trimmed ? 'Attach at least one file or write a note' : ''),
      note: trimmed.length > 1000 ? 'Note must be 1000 characters or fewer' : '',
    };
    setFields(errs);
    setError('');
    if (hasErrors(errs)) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    fd.append('note', trimmed);
    setBusy(true);
    try {
      await api.post(`/submissions/task/${task._id}`, fd);
      onDone();
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Modal title={(resubmit ? 'Resubmit: ' : 'Submit: ') + task.title} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Alert>{error}</Alert>
        <div className="field">
          <label htmlFor="u-files">Files (reports, code, documents)</label>
          <input id="u-files" type="file" multiple onChange={(e) => {
            const picked = [...e.target.files];
            setFiles(picked);
            setFields((p) => ({ ...p, files: validateFiles(picked) }));
          }} aria-invalid={!!fields.files} />
          <span className="field-hint">Up to 8 files, max 25 MB each.</span>
          <FieldError>{fields.files}</FieldError>
        </div>
        <div className="field">
          <label htmlFor="u-note">Note for your trainer</label>
          <textarea id="u-note" maxLength={1000} value={note} onChange={(e) => { setNote(e.target.value); if (fields.note || fields.files) setFields({}); }} aria-invalid={!!fields.note} />
          <FieldError>{fields.note}</FieldError>
        </div>
        <button className="primary" disabled={busy}>{busy ? 'Uploading…' : resubmit ? 'Resubmit work' : 'Submit work'}</button>
      </form>
    </Modal>
  );
}
