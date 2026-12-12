import { pool } from '../config/database.js';

export async function list(userId) {
  const { rows } = await pool.query(`SELECT s.id,s.customer_id,s.product_id,s.quantity,s.amount,s.sold_at,
    c.name AS customer_name,p.name AS product_name FROM sales s
    JOIN customers c ON c.id=s.customer_id JOIN products p ON p.id=s.product_id
    WHERE s.user_id=$1 ORDER BY s.sold_at DESC`, [userId]);
  return rows;
}
export async function customerExists(userId, id) {
  const { rowCount } = await pool.query('SELECT id FROM customers WHERE id=$1 AND user_id=$2', [id, userId]);
  return rowCount > 0;
}
export async function create(userId, { customerId, productId, quantity, unitPrice, amount }) {
  const { rows } = await pool.query(`INSERT INTO sales(user_id,customer_id,product_id,quantity,unit_price,amount)
    VALUES($1,$2,$3,$4,$5,$6) RETURNING id,customer_id,product_id,quantity,amount,sold_at`,
  [userId, customerId, productId, quantity, unitPrice, amount]);
  return rows[0];
}
export async function remove(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM sales WHERE id=$1 AND user_id=$2', [id, userId]);
  return rowCount > 0;
}
