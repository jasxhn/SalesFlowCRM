import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '../api/api';
import Modal from '../components/Modal';
import { formatINR, formatNumber, formatDate } from '../utils/format';

const EMPTY_FORM = { customer_id: '', product_id: '', quantity: 1 };

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadSales = useCallback(async () => {
    try {
      setSales(await api.get('/sales'));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadSales(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSales]);

  useEffect(() => {
    api.get('/customers').then(setCustomers).catch(() => {});
    api.get('/products').then(setProducts).catch(() => {});
  }, []);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function openAdd() {
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  // live total shown in the popup (the server calculates the real amount again)
  const selectedProduct = products.find((p) => String(p.id) === String(form.product_id));
  const previewTotal = selectedProduct ? selectedProduct.price * (Number(form.quantity) || 0) : 0;

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await api.post('/sales', {
        customer_id: Number(form.customer_id),
        product_id: Number(form.product_id),
        quantity: Number(form.quantity),
      });
      setModalOpen(false);
      loadSales();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(s) {
    if (!window.confirm(`Delete this sale (${s.product_name} to ${s.customer_name})?`)) return;
    try {
      await api.del(`/sales/${s.id}`);
      loadSales();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExport() {
    try {
      await downloadFile('/export/sales', 'sales.xlsx');
    } catch (err) {
      setError(err.message);
    }
  }

  const needsSetup = customers.length === 0 || products.length === 0;

  return (
    <div>
      <div className="page-header">
        <h2>Sales</h2>
        <div className="header-actions">
          <button type="button" className="btn btn-outline" onClick={handleExport}>
            Export to Excel
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            + Record Sale
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <p className="empty">Loading...</p>
        ) : sales.length === 0 ? (
          <p className="empty">No sales yet. Click "+ Record Sale".</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td>{s.customer_name}</td>
                    <td>{s.product_name}</td>
                    <td>{formatNumber(s.quantity)}</td>
                    <td>{formatINR(s.amount)}</td>
                    <td>{formatDate(s.sold_at)}</td>
                    <td className="col-actions">
                      <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(s)}>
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

      <Modal open={modalOpen} title="Record Sale" onClose={() => setModalOpen(false)}>
        {needsSetup ? (
          <div>
            <p>
              To record a sale you need at least one customer and one product. Add them first from the
              Customers and Products pages.
            </p>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave}>
            {formError && <div className="alert alert-error">{formError}</div>}

            <label className="field">
              <span>Customer *</span>
              <select
                className="input"
                value={form.customer_id}
                onChange={(e) => setField('customer_id', e.target.value)}
                required
              >
                <option value="">Select a customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Product *</span>
              <select
                className="input"
                value={form.product_id}
                onChange={(e) => setField('product_id', e.target.value)}
                required
              >
                <option value="">Select a product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({formatINR(p.price)})</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Quantity *</span>
              <input
                className="input"
                type="number"
                min="1"
                step="1"
                value={form.quantity}
                onChange={(e) => setField('quantity', e.target.value)}
                required
              />
            </label>

            <p className="total-line">
              Total: <strong>{formatINR(previewTotal)}</strong>
            </p>

            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Sale'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}