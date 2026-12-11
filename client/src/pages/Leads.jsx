import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '../api/api';
import Modal from '../components/Modal';
import { formatINR, formatDate } from '../utils/format';

const STAGES = ['New', 'Contacted', 'Negotiation', 'Won', 'Lost'];
const EMPTY_FORM = { name: '', phone: '', email: '', expected_value: '', stage: 'New' };

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // add / edit popup
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // convert popup
  const [convertLead, setConvertLead] = useState(null);
  const [convertCategory, setConvertCategory] = useState('');
  const [convertError, setConvertError] = useState('');

  const loadLeads = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (stageFilter) params.set('stage', stageFilter);
      setLeads(await api.get(`/leads?${params.toString()}`));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, stageFilter]);

  useEffect(() => {
    const t = setTimeout(loadLeads, 300);
    return () => clearTimeout(t);
  }, [loadLeads]);

  useEffect(() => {
    api.get('/categories').then(setCategories).catch(() => {});
  }, []);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(l) {
    setEditingId(l.id);
    setForm({
      name: l.name,
      phone: l.phone || '',
      email: l.email || '',
      expected_value: l.expected_value,
      stage: l.stage,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      name: form.name,
      phone: form.phone,
      email: form.email,
      expected_value: Number(form.expected_value || 0),
      stage: form.stage,
    };
    try {
      if (editingId) {
        await api.put(`/leads/${editingId}`, payload);
      } else {
        await api.post('/leads', payload);
      }
      setModalOpen(false);
      loadLeads();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // the deal tracker: change the stage straight from the table
  async function handleStageChange(lead, stage) {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/leads/${lead.id}/stage`, { stage });
      setLeads((rows) => rows.map((r) => (r.id === lead.id ? { ...r, stage } : r)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(lead) {
    if (!window.confirm(`Delete lead "${lead.name}"?`)) return;
    try {
      await api.del(`/leads/${lead.id}`);
      loadLeads();
    } catch (err) {
      setError(err.message);
    }
  }

  function openConvert(lead) {
    setConvertLead(lead);
    setConvertCategory('');
    setConvertError('');
  }

  async function handleConvert(e) {
    e.preventDefault();
    setConvertError('');
    try {
      await api.post(`/leads/${convertLead.id}/convert`, {
        category_id: convertCategory ? Number(convertCategory) : null,
      });
      setSuccess(`"${convertLead.name}" is now a customer.`);
      setConvertLead(null);
      loadLeads();
    } catch (err) {
      setConvertError(err.message);
    }
  }

  async function handleExport() {
    try {
      await downloadFile('/export/leads', 'leads.xlsx');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Leads</h2>
        <div className="header-actions">
          <button type="button" className="btn btn-outline" onClick={handleExport}>
            Export to Excel
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            + Add Lead
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="toolbar">
        <input
          className="input"
          placeholder="Search by name, phone or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input input-auto" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="card">
        {loading ? (
          <p className="empty">Loading...</p>
        ) : leads.length === 0 ? (
          <p className="empty">
            {search || stageFilter ? 'No leads match your filters.' : 'No leads yet. Click "+ Add Lead".'}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Expected Value</th>
                  <th>Stage (deal tracker)</th>
                  <th>Added</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td>
                      {l.name}
                      {l.email && <div className="sub-text">{l.email}</div>}
                    </td>
                    <td>{l.phone}</td>
                    <td>{formatINR(l.expected_value)}</td>
                    <td>
                      {l.converted ? (
                        <span className="badge badge-green">Converted</span>
                      ) : (
                        <select
                          className={`input input-auto stage-select stage-${l.stage.toLowerCase()}`}
                          value={l.stage}
                          onChange={(e) => handleStageChange(l, e.target.value)}
                        >
                          {STAGES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td>{formatDate(l.created_at)}</td>
                    <td className="col-actions">
                      {!l.converted && (
                        <button type="button" className="btn btn-small btn-success" onClick={() => openConvert(l)}>
                          Convert
                        </button>
                      )}
                      <button type="button" className="btn btn-small btn-outline" onClick={() => openEdit(l)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(l)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* add / edit lead */}
      <Modal open={modalOpen} title={editingId ? 'Edit Lead' : 'Add Lead'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave}>
          {formError && <div className="alert alert-error">{formError}</div>}

          <label className="field">
            <span>Name *</span>
            <input className="input" value={form.name} onChange={(e) => setField('name', e.target.value)} required />
          </label>
          <label className="field">
            <span>Phone</span>
            <input className="input" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
          </label>
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
          </label>
          <label className="field">
            <span>Expected Value (₹)</span>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              value={form.expected_value}
              onChange={(e) => setField('expected_value', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Stage</span>
            <select className="input" value={form.stage} onChange={(e) => setField('stage', e.target.value)}>
              {STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>

                    <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* convert lead to customer */}
      <Modal open={!!convertLead} title="Convert Lead to Customer" onClose={() => setConvertLead(null)}>
        {convertLead && (
          <form onSubmit={handleConvert}>
            {convertError && <div className="alert alert-error">{convertError}</div>}
            <p>
              <strong>{convertLead.name}</strong> will be added to your customers and this lead will be
              marked as Won.
            </p>
            <label className="field">
              <span>Put the customer in a category (optional)</span>
              <select className="input" value={convertCategory} onChange={(e) => setConvertCategory(e.target.value)}>
                <option value="">No category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </label>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setConvertLead(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-success">Convert</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}