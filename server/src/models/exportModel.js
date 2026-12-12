import { pool } from '../config/database.js';

export async function customers(userId) {
  const { rows } = await pool.query(`SELECT c.name,c.phone,c.email,COALESCE(cat.name,'') AS category,c.created_at
    FROM customers c LEFT JOIN categories cat ON cat.id=c.category_id AND cat.user_id=c.user_id
    WHERE c.user_id=$1 ORDER BY c.created_at DESC`, [userId]);
  return rows;
}
export async function leads(userId) {
  const { rows } = await pool.query('SELECT name,phone,email,expected_value,stage,converted,created_at FROM leads WHERE user_id=$1 ORDER BY created_at DESC', [userId]);
  return rows;
}
export async function sales(userId) {
  const { rows } = await pool.query(`SELECT c.name AS customer,p.name AS product,s.quantity,s.unit_price,s.amount,s.sold_at
    FROM sales s JOIN customers c ON c.id=s.customer_id JOIN products p ON p.id=s.product_id
    WHERE s.user_id=$1 ORDER BY s.sold_at DESC`, [userId]);
  return rows;
}
