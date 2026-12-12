import { pool } from '../config/database.js';

const fields = 'id,name,phone,email,expected_value,stage,converted,created_at';
export async function list(userId, search = '', stage = '') {
  const pattern = `%${search}%`;
  const { rows } = await pool.query(`SELECT ${fields} FROM leads WHERE user_id=$1
    AND ($2='%%' OR name ILIKE $2 OR phone ILIKE $2 OR email ILIKE $2)
    AND ($3='' OR stage=$3) ORDER BY created_at DESC`, [userId, pattern, stage]);
  return rows;
}
export async function create(userId, lead) {
  const { name, phone, email, expected, stage } = lead;
  const { rows } = await pool.query(`INSERT INTO leads(user_id,name,phone,email,expected_value,stage)
    VALUES($1,$2,$3,$4,$5,$6) RETURNING ${fields}`, [userId, name, phone, email, expected, stage]);
  return rows[0];
}
export async function update(userId, id, lead) {
  const { name, phone, email, expected, stage } = lead;
  const { rows } = await pool.query(`UPDATE leads SET name=$1,phone=$2,email=$3,expected_value=$4,stage=$5
    WHERE id=$6 AND user_id=$7 RETURNING ${fields}`, [name, phone, email, expected, stage, id, userId]);
  return rows[0] || null;
}
export async function updateStage(userId, id, stage) {
  const { rows } = await pool.query('UPDATE leads SET stage=$1 WHERE id=$2 AND user_id=$3 RETURNING id,stage', [stage, id, userId]);
  return rows[0] || null;
}
export async function remove(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM leads WHERE id=$1 AND user_id=$2', [id, userId]);
  return rowCount > 0;
}
export async function convert(userId, leadId, categoryId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT * FROM leads WHERE id=$1 AND user_id=$2 FOR UPDATE', [leadId, userId]);
    if (!rows[0]) {
      const error = new Error('Lead not found'); error.status = 404; throw error;
    }
    if (rows[0].converted) {
      const error = new Error('This lead has already been converted.'); error.status = 409; throw error;
    }
    const lead = rows[0];
    const created = await client.query(`INSERT INTO customers(user_id,name,phone,email,category_id)
      VALUES($1,$2,$3,$4,$5) RETURNING id,name,phone,email,category_id,created_at`,
    [userId, lead.name, lead.phone, lead.email, categoryId]);
    await client.query("UPDATE leads SET converted=TRUE,stage='Won' WHERE id=$1 AND user_id=$2", [leadId, userId]);
    await client.query('COMMIT');
    return created.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
