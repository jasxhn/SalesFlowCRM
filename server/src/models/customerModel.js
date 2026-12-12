import { pool } from '../config/database.js';

const fields = 'id,name,phone,email,category_id,created_at';
export async function list(userId, search = '') {
  const pattern = `%${search}%`;
  const { rows } = await pool.query(`SELECT c.id,c.name,c.phone,c.email,c.category_id,cat.name AS category_name,c.created_at
    FROM customers c LEFT JOIN categories cat ON cat.id=c.category_id AND cat.user_id=c.user_id
    WHERE c.user_id=$1 AND ($2='%%' OR c.name ILIKE $2 OR c.phone ILIKE $2 OR c.email ILIKE $2)
    ORDER BY c.created_at DESC`, [userId, pattern]);
  return rows;
}
export async function create(userId, customer) {
  const { name, phone, email, categoryId } = customer;
  const { rows } = await pool.query(`INSERT INTO customers(user_id,name,phone,email,category_id)
    VALUES($1,$2,$3,$4,$5) RETURNING ${fields}`, [userId, name, phone, email, categoryId]);
  return rows[0];
}
export async function update(userId, id, customer) {
  const { name, phone, email, categoryId } = customer;
  const { rows } = await pool.query(`UPDATE customers SET name=$1,phone=$2,email=$3,category_id=$4
    WHERE id=$5 AND user_id=$6 RETURNING ${fields}`, [name, phone, email, categoryId, id, userId]);
  return rows[0] || null;
}
export async function remove(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM customers WHERE id=$1 AND user_id=$2', [id, userId]);
  return rowCount > 0;
}
