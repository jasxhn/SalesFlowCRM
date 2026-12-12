import { pool } from '../config/database.js';

export async function list(userId) {
  const { rows } = await pool.query(`SELECT p.id,p.name,p.price,p.category_id,c.name AS category_name,p.created_at
    FROM products p LEFT JOIN categories c ON c.id=p.category_id AND c.user_id=p.user_id
    WHERE p.user_id=$1 ORDER BY p.name`, [userId]);
  return rows;
}
export async function create(userId, { name, price, categoryId }) {
  const { rows } = await pool.query(`INSERT INTO products(user_id,name,price,category_id)
    VALUES($1,$2,$3,$4) RETURNING id,name,price,category_id,created_at`, [userId, name, price, categoryId]);
  return rows[0];
}
export async function update(userId, id, { name, price, categoryId }) {
  const { rows } = await pool.query(`UPDATE products SET name=$1,price=$2,category_id=$3
    WHERE id=$4 AND user_id=$5 RETURNING id,name,price,category_id,created_at`, [name, price, categoryId, id, userId]);
  return rows[0] || null;
}
export async function remove(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM products WHERE id=$1 AND user_id=$2', [id, userId]);
  return rowCount > 0;
}
export async function findPrice(userId, id) {
  const { rows } = await pool.query('SELECT price FROM products WHERE id=$1 AND user_id=$2', [id, userId]);
  return rows[0] || null;
}
