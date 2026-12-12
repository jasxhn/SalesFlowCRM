import { pool } from '../config/database.js';

export async function list(userId) {
  const { rows } = await pool.query('SELECT id,name,created_at FROM categories WHERE user_id=$1 ORDER BY name', [userId]);
  return rows;
}
export async function create(userId, name) {
  const { rows } = await pool.query('INSERT INTO categories(user_id,name) VALUES($1,$2) RETURNING id,name,created_at', [userId, name]);
  return rows[0];
}
export async function update(userId, id, name) {
  const { rows } = await pool.query('UPDATE categories SET name=$1 WHERE id=$2 AND user_id=$3 RETURNING id,name,created_at', [name, id, userId]);
  return rows[0] || null;
}
export async function remove(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM categories WHERE id=$1 AND user_id=$2', [id, userId]);
  return rowCount > 0;
}
export async function belongsToUser(userId, id) {
  const { rowCount } = await pool.query('SELECT id FROM categories WHERE id=$1 AND user_id=$2', [id, userId]);
  return rowCount > 0;
}
