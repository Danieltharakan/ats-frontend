import { useState } from 'react';
import api, { errMsg } from '../api';
import useFetch from '../hooks/useFetch';
import { Alert, Empty, FieldError, Loading, Modal, PageHead } from '../components/ui';
import { hasErrors, serverFieldErrors, validateDomainName } from '../utils/validation';

export default function Domains() {
  const { data, loading, reload } = useFetch('/domains');
  const [form, setForm] = useState(null);
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');

  const open = (d = { name: '', description: '' }) => { setForm({ ...d, description: d.description || '' }); setFields({}); setError(''); };
  const close = () => { setForm(null); setFields({}); setError(''); };

  const validate = (f) => ({
    name: validateDomainName(f.name),
    description: f.description && f.description.trim().length > 300 ? 'Description must be 300 characters or fewer' : '',
  });

  const save = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setFields(errs);
    setError('');
    if (hasErrors(errs)) return;
    const payload = { name: form.name.trim(), description: (form.description || '').trim() };
    try {
      if (form._id) await api.put('/domains/' + form._id, payload);
      else await api.post('/domains', payload);
      close();
      reload();
    } catch (err) {
      const sErr = serverFieldErrors(err);
      if (Object.keys(sErr).length) setFields(sErr);
      setError(errMsg(err));
    }
  };
  const del = async (d) => {
    if (!confirm(`Delete domain "${d.name}"?`)) return;
    try { await api.delete('/domains/' + d._id); reload(); } catch (err) { setError(errMsg(err)); }
  };

  return (
    <>
      <PageHead title="Domains" sub="Training categories trainees and trainers belong to">
        <button className="primary" onClick={() => open()}>Add domain</button>
      </PageHead>
      {!form && <Alert>{error}</Alert>}
      {loading ? <Loading /> : !data.length ? <Empty>No domains yet. Add the first one.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Description</th><th /></tr></thead>
          <tbody>{data.map((d) => (
            <tr key={d._id}>
              <td><strong>{d.name}</strong></td><td>{d.description || '—'}</td>
              <td className="row"><button className="small" onClick={() => open(d)}>Edit</button><button className="small danger" onClick={() => del(d)}>Delete</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {form && (
        <Modal title={form._id ? 'Edit domain' : 'Add domain'} onClose={close}>
          <form onSubmit={save} noValidate>
            <Alert>{error}</Alert>
            <div className="field">
              <label htmlFor="d-name">Name</label>
              <input
                id="d-name"
                value={form.name}
                maxLength={60}
                placeholder="e.g. Full Stack Development"
                onChange={(e) => { setForm({ ...form, name: e.target.value }); if (fields.name) setFields({ ...fields, name: '' }); }}
                onBlur={() => setFields((p) => ({ ...p, name: validateDomainName(form.name) }))}
                aria-invalid={!!fields.name}
              />
              <FieldError>{fields.name}</FieldError>
            </div>
            <div className="field">
              <label htmlFor="d-desc">Description</label>
              <textarea
                id="d-desc"
                value={form.description || ''}
                maxLength={300}
                placeholder="Short summary of skills covered"
                onChange={(e) => { setForm({ ...form, description: e.target.value }); if (fields.description) setFields({ ...fields, description: '' }); }}
                aria-invalid={!!fields.description}
              />
              <span className="field-hint">{(form.description || '').length}/300 characters</span>
              <FieldError>{fields.description}</FieldError>
            </div>
            <button className="primary">Save domain</button>
          </form>
        </Modal>
      )}
    </>
  );
}
