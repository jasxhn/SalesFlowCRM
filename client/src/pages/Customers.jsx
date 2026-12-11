import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '../api/api';
import Modal from '../components/Modal';
import { formatDate } from '../utils/format';

const EMPTY_FORM = { name: '', phone: '', email: '', category_id: '' };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = adding a new customer
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    try {
      const rows = await api.get(`/customers?search=${encodeURIComponent(search)}`);
      setCustomers(rows);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  // wait 300ms after typing stops, so we don't call the server on every key
  useEffect(() => {
    const t = setTimeout(loadCustomers, 300);
    return () => clearTimeout(t);
  }, [loadCustomers]);

  useEffect(() => {
    api.get('/categories').then(setCategories).catch(() => {});
  }, []);

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(c) {
    setEditingId(c.id);
    setForm({
      name: c.name,
      phone: c.phone || '',
      email: c.email || '',
      category_id: c.category_id ?? '',
    });
    setFormError('');
    setModalOpen(true);
  }

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      name: form.name,
      phone: form.phone,
      email: form.email,
      category_id: form.category_id ? Number(form.category_id) : null,
    };
    try {
      if (editingId) {
        await api.put(`/customers/${editingId}`, payload);
      } else {
        await api.post('/customers', payload);
      }
      setModalOpen(false);
      loadCustomers();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c) {
    if (!window.confirm(`Delete customer "${c.name}"? Their sales will be deleted too.`)) return;
    try {
      await api.del(`/customers/${c.id}`);
      loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExport() {
    try {
      await downloadFile('/export/customers', 'customers.xlsx');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Customers</h2>
        <div className="header-actions">
          <button type="button" className="btn btn-outline" onClick={handleExport}>
            Export to Excel
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            + Add Customer
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <input
          className="input"
          placeholder="Search by name, phone or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card">
        {loading ? (
          <p className="empty">Loading...</p>
        ) : customers.length === 0 ? (
          <p className="empty">
            {search ? 'No customers match your search.' : 'No customers yet. Click "+ Add Customer".'}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Category</th>
                  <th>Added</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.phone}</td>
                    <td>{c.email}</td>
                    <td>{c.category_name ? <span className="badge">{c.category_name}</span> : '-'}</td>
                    <td>{formatDate(c.created_at)}</td>
                    <td className="col-actions">
                      <button type="button" className="btn btn-small btn-outline" onClick={() => openEdit(c)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(c)}>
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

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Customer' : 'Add Customer'}
        onClose={() => setModalOpen(false)}
      >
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
            <span>Category</span>
            <select
              className="input"
              value={form.category_id}
              onChange={(e) => setField('category_id', e.target.value)}
            >
              <option value="">No category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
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
    </div>
  );
}