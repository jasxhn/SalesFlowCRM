import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/api';
import Modal from '../components/Modal';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState(null); // { id, name } while the rename popup is open
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    try {
      setCategories(await api.get('/categories'));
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

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/categories', { name: newName });
      setNewName('');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRename(e) {
    e.preventDefault();
    setFormError('');
    try {
      await api.put(`/categories/${editing.id}`, { name: editing.name });
      setEditing(null);
      load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleDelete(cat) {
    if (!window.confirm(`Delete "${cat.name}"? Customers and products in it will become uncategorised.`)) return;
    try {
      await api.del(`/categories/${cat.id}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Categories</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="toolbar" onSubmit={handleAdd}>
        <input
          className="input"
          placeholder="New category name (e.g. Software)"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          required
        />
        <button type="submit" className="btn btn-primary">Add Category</button>
      </form>

      <div className="card">
        {loading ? (
          <p className="empty">Loading...</p>
        ) : categories.length === 0 ? (
          <p className="empty">No categories yet. Add your first one above.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td>{cat.name}</td>
                    <td className="col-actions">
                      <button
                        type="button"
                        className="btn btn-small btn-outline"
                        onClick={() => {
                          setFormError('');
                          setEditing({ id: cat.id, name: cat.name });
                        }}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        className="btn btn-small btn-danger"
                        onClick={() => handleDelete(cat)}
                      >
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

      <Modal open={!!editing} title="Rename Category" onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={handleRename}>
            {formError && <div className="alert alert-error">{formError}</div>}
            <label className="field">
              <span>Name</span>
              <input
                className="input"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                required
              />
            </label>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}