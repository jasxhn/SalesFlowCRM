import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/api';
import Modal from '../components/Modal';
import { formatINR } from '../utils/format';

const EMPTY_FORM = { name: '', price: '', category_id: '' };

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setProducts(await api.get('/products'));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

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

  function openEdit(p) {
    setEditingId(p.id);
    setForm({ name: p.name, price: p.price, category_id: p.category_id ?? '' });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      name: form.name,
      price: Number(form.price || 0),
      category_id: form.category_id ? Number(form.category_id) : null,
    };
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p) {
    if (!window.confirm(`Delete product "${p.name}"? Its sales records will be deleted too.`)) return;
    try {
      await api.del(`/products/${p.id}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Products</h2>
        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            + Add Product
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <p className="empty">Loading...</p>
        ) : products.length === 0 ? (
          <p className="empty">No products yet. Click "+ Add Product".</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Category</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{formatINR(p.price)}</td>
                    <td>{p.category_name ? <span className="badge">{p.category_name}</span> : '-'}</td>
                    <td className="col-actions">
                      <button type="button" className="btn btn-small btn-outline" onClick={() => openEdit(p)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(p)}>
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

      <Modal open={modalOpen} title={editingId ? 'Edit Product' : 'Add Product'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave}>
          {formError && <div className="alert alert-error">{formError}</div>}

          <label className="field">
            <span>Name *</span>
            <input className="input" value={form.name} onChange={(e) => setField('name', e.target.value)} required />
          </label>
          <label className="field">
            <span>Price (₹) *</span>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              value={form.price}
              onChange={(e) => setField('price', e.target.value)}
              required
            />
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