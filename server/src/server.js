import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createWorkbookBuffer } from './xlsx.js';

const { DATABASE_URL, JWT_SECRET } = process.env;
if (!DATABASE_URL) throw new Error('DATABASE_URL is required. Configure server/.env.');
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be configured and at least 32 characters long.');

const pool = new Pool({ connectionString: DATABASE_URL, max: 10, connectionTimeoutMillis: 10_000 });
const app = express();
const PORT = Number(process.env.PORT || 5000);
const stages = ['New', 'Contacted', 'Negotiation', 'Won', 'Lost'];

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',').map((origin) => origin.trim()) || 'http://localhost:5173' }));
app.use(express.json({ limit: '32kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: 'draft-8', legacyHeaders: false }));

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(30) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS categories (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, name)
);
CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(254) NOT NULL DEFAULT '',
  category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS leads (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(254) NOT NULL DEFAULT '',
  expected_value NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (expected_value >= 0),
  stage VARCHAR(20) NOT NULL DEFAULT 'New' CHECK (stage IN ('New','Contacted','Negotiation','Won','Lost')),
  converted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  price NUMERIC(14,2) NOT NULL CHECK (price >= 0),
  category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sales (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  amount NUMERIC(16,2) NOT NULL CHECK (amount >= 0),
  sold_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS customers_user_idx ON customers(user_id);
CREATE INDEX IF NOT EXISTS leads_user_idx ON leads(user_id);
CREATE INDEX IF NOT EXISTS products_user_idx ON products(user_id);
CREATE INDEX IF NOT EXISTS sales_user_idx ON sales(user_id);
`;

function asyncRoute(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
function text(value, field, max = 120, required = false) {
  const result = typeof value === 'string' ? value.trim() : '';
  if (required && !result) throw Object.assign(new Error(`${field} is required`), { status: 400 });
  if (result.length > max) throw Object.assign(new Error(`${field} must be ${max} characters or fewer`), { status: 400 });
  return result;
}
function money(value, field, { required = false } = {}) {
  if ((value === '' || value == null) && !required) return 0;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 999999999999) throw Object.assign(new Error(`${field} must be a valid non-negative amount`), { status: 400 });
  return n;
}
function positiveId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw Object.assign(new Error('Invalid record id'), { status: 400 });
  return id;
}
function nullableId(value) {
  if (value == null || value === '') return null;
  return positiveId(value);
}
function validateStage(stage) {
  if (!stages.includes(stage)) throw Object.assign(new Error(`Stage must be one of: ${stages.join(', ')}`), { status: 400 });
  return stage;
}
async function ownedCategory(userId, categoryId) {
  if (categoryId == null) return;
  const { rowCount } = await pool.query('SELECT id FROM categories WHERE id=$1 AND user_id=$2', [categoryId, userId]);
  if (!rowCount) throw Object.assign(new Error('Category not found'), { status: 404 });
}

function authenticate(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Your session is invalid or expired. Please log in again.' });
  }
}

app.get('/api/health', asyncRoute(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
}));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const username = text(req.body?.username, 'Username', 30, true).toLowerCase();
  const password = req.body?.password;
  if (!/^[a-z0-9_]{3,30}$/.test(username)) return res.status(400).json({ error: 'Username must be 3 to 30 characters and use only letters, numbers, or underscores.' });
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const { rows } = await pool.query('INSERT INTO users(username,password_hash) VALUES($1,$2) RETURNING id,username', [username, passwordHash]);
    const user = rows[0];
    res.status(201).json({ user, token: jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' }) });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'That username is already registered.' });
    throw error;
  }
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const username = text(req.body?.username, 'Username', 30, true).toLowerCase();
  const password = req.body?.password;
  if (typeof password !== 'string' || password.length > 128) return res.status(401).json({ error: 'Invalid username or password.' });
  const { rows } = await pool.query('SELECT id,username,password_hash FROM users WHERE username=$1', [username]);
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].password_hash))) return res.status(401).json({ error: 'Invalid username or password.' });
  const user = { id: rows[0].id, username: rows[0].username };
  res.json({ user, token: jwt.sign(user, JWT_SECRET, { expiresIn: '7d' }) });
}));

app.use('/api', authenticate);
app.get('/api/auth/me', (req, res) => res.json({ user: { id: req.user.id, username: req.user.username } }));

app.get('/api/categories', asyncRoute(async (req, res) => {
  const { rows } = await pool.query('SELECT id,name,created_at FROM categories WHERE user_id=$1 ORDER BY name', [req.user.id]); res.json(rows);
}));
app.post('/api/categories', asyncRoute(async (req, res) => {
  const name = text(req.body?.name, 'Name', 80, true);
  const { rows } = await pool.query('INSERT INTO categories(user_id,name) VALUES($1,$2) RETURNING id,name,created_at', [req.user.id, name]); res.status(201).json(rows[0]);
}));
app.put('/api/categories/:id', asyncRoute(async (req, res) => {
  const id = positiveId(req.params.id); const name = text(req.body?.name, 'Name', 80, true);
  const { rows } = await pool.query('UPDATE categories SET name=$1 WHERE id=$2 AND user_id=$3 RETURNING id,name,created_at', [name,id,req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Category not found' }); res.json(rows[0]);
}));
app.delete('/api/categories/:id', asyncRoute(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM categories WHERE id=$1 AND user_id=$2', [positiveId(req.params.id),req.user.id]);
  if (!rowCount) return res.status(404).json({ error: 'Category not found' }); res.status(204).end();
}));

app.get('/api/customers', asyncRoute(async (req, res) => {
  const search = `%${String(req.query.search || '').trim()}%`;
  const { rows } = await pool.query(`SELECT c.id,c.name,c.phone,c.email,c.category_id,cat.name AS category_name,c.created_at
    FROM customers c LEFT JOIN categories cat ON cat.id=c.category_id AND cat.user_id=c.user_id
    WHERE c.user_id=$1 AND ($2='%%' OR c.name ILIKE $2 OR c.phone ILIKE $2 OR c.email ILIKE $2) ORDER BY c.created_at DESC`, [req.user.id,search]); res.json(rows);
}));
app.post('/api/customers', asyncRoute(async (req, res) => {
  const name=text(req.body?.name,'Name',120,true), phone=text(req.body?.phone,'Phone',40), email=text(req.body?.email,'Email',254), categoryId=nullableId(req.body?.category_id);
  await ownedCategory(req.user.id,categoryId);
  const { rows }=await pool.query('INSERT INTO customers(user_id,name,phone,email,category_id) VALUES($1,$2,$3,$4,$5) RETURNING id,name,phone,email,category_id,created_at',[req.user.id,name,phone,email,categoryId]); res.status(201).json(rows[0]);
}));
app.put('/api/customers/:id', asyncRoute(async (req,res)=>{
  const id=positiveId(req.params.id), name=text(req.body?.name,'Name',120,true), phone=text(req.body?.phone,'Phone',40), email=text(req.body?.email,'Email',254), categoryId=nullableId(req.body?.category_id);
  await ownedCategory(req.user.id,categoryId);
  const {rows}=await pool.query('UPDATE customers SET name=$1,phone=$2,email=$3,category_id=$4 WHERE id=$5 AND user_id=$6 RETURNING id,name,phone,email,category_id,created_at',[name,phone,email,categoryId,id,req.user.id]); if(!rows[0])return res.status(404).json({error:'Customer not found'}); res.json(rows[0]);
}));
app.delete('/api/customers/:id', asyncRoute(async(req,res)=>{const {rowCount}=await pool.query('DELETE FROM customers WHERE id=$1 AND user_id=$2',[positiveId(req.params.id),req.user.id]);if(!rowCount)return res.status(404).json({error:'Customer not found'});res.status(204).end();}));

app.get('/api/leads', asyncRoute(async(req,res)=>{
  const search=`%${String(req.query.search||'').trim()}%`, stage=String(req.query.stage||'');
  const {rows}=await pool.query(`SELECT id,name,phone,email,expected_value,stage,converted,created_at FROM leads WHERE user_id=$1 AND ($2='%%' OR name ILIKE $2 OR phone ILIKE $2 OR email ILIKE $2) AND ($3='' OR stage=$3) ORDER BY created_at DESC`,[req.user.id,search,stage]);res.json(rows);
}));
app.post('/api/leads', asyncRoute(async(req,res)=>{const name=text(req.body?.name,'Name',120,true),phone=text(req.body?.phone,'Phone',40),email=text(req.body?.email,'Email',254),expected=money(req.body?.expected_value,'Expected value'),stage=validateStage(req.body?.stage||'New');const {rows}=await pool.query('INSERT INTO leads(user_id,name,phone,email,expected_value,stage) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,name,phone,email,expected_value,stage,converted,created_at',[req.user.id,name,phone,email,expected,stage]);res.status(201).json(rows[0]);}));
app.put('/api/leads/:id', asyncRoute(async(req,res)=>{const id=positiveId(req.params.id),name=text(req.body?.name,'Name',120,true),phone=text(req.body?.phone,'Phone',40),email=text(req.body?.email,'Email',254),expected=money(req.body?.expected_value,'Expected value'),stage=validateStage(req.body?.stage||'New');const {rows}=await pool.query('UPDATE leads SET name=$1,phone=$2,email=$3,expected_value=$4,stage=$5 WHERE id=$6 AND user_id=$7 RETURNING id,name,phone,email,expected_value,stage,converted,created_at',[name,phone,email,expected,stage,id,req.user.id]);if(!rows[0])return res.status(404).json({error:'Lead not found'});res.json(rows[0]);}));
app.patch('/api/leads/:id/stage', asyncRoute(async(req,res)=>{const stage=validateStage(req.body?.stage);const {rows}=await pool.query('UPDATE leads SET stage=$1 WHERE id=$2 AND user_id=$3 RETURNING id,stage',[stage,positiveId(req.params.id),req.user.id]);if(!rows[0])return res.status(404).json({error:'Lead not found'});res.json(rows[0]);}));
app.delete('/api/leads/:id',asyncRoute(async(req,res)=>{const {rowCount}=await pool.query('DELETE FROM leads WHERE id=$1 AND user_id=$2',[positiveId(req.params.id),req.user.id]);if(!rowCount)return res.status(404).json({error:'Lead not found'});res.status(204).end();}));
app.post('/api/leads/:id/convert',asyncRoute(async(req,res)=>{
  const leadId=positiveId(req.params.id), categoryId=nullableId(req.body?.category_id); await ownedCategory(req.user.id,categoryId);
  const client=await pool.connect();
  try { await client.query('BEGIN'); const {rows}=await client.query('SELECT * FROM leads WHERE id=$1 AND user_id=$2 FOR UPDATE',[leadId,req.user.id]); if(!rows[0]){await client.query('ROLLBACK');return res.status(404).json({error:'Lead not found'});} if(rows[0].converted){await client.query('ROLLBACK');return res.status(409).json({error:'This lead has already been converted.'});}
    const lead=rows[0]; const created=await client.query('INSERT INTO customers(user_id,name,phone,email,category_id) VALUES($1,$2,$3,$4,$5) RETURNING id,name,phone,email,category_id,created_at',[req.user.id,lead.name,lead.phone,lead.email,categoryId]); await client.query("UPDATE leads SET converted=TRUE,stage='Won' WHERE id=$1 AND user_id=$2",[leadId,req.user.id]); await client.query('COMMIT');res.status(201).json({customer:created.rows[0]});
  } catch(error){await client.query('ROLLBACK');throw error;} finally{client.release();}
}));

app.get('/api/products',asyncRoute(async(req,res)=>{const {rows}=await pool.query('SELECT p.id,p.name,p.price,p.category_id,c.name AS category_name,p.created_at FROM products p LEFT JOIN categories c ON c.id=p.category_id AND c.user_id=p.user_id WHERE p.user_id=$1 ORDER BY p.name',[req.user.id]);res.json(rows);}));
app.post('/api/products',asyncRoute(async(req,res)=>{const name=text(req.body?.name,'Name',120,true),price=money(req.body?.price,'Price',{required:true}),categoryId=nullableId(req.body?.category_id);await ownedCategory(req.user.id,categoryId);const {rows}=await pool.query('INSERT INTO products(user_id,name,price,category_id) VALUES($1,$2,$3,$4) RETURNING id,name,price,category_id,created_at',[req.user.id,name,price,categoryId]);res.status(201).json(rows[0]);}));
app.put('/api/products/:id',asyncRoute(async(req,res)=>{const id=positiveId(req.params.id),name=text(req.body?.name,'Name',120,true),price=money(req.body?.price,'Price',{required:true}),categoryId=nullableId(req.body?.category_id);await ownedCategory(req.user.id,categoryId);const {rows}=await pool.query('UPDATE products SET name=$1,price=$2,category_id=$3 WHERE id=$4 AND user_id=$5 RETURNING id,name,price,category_id,created_at',[name,price,categoryId,id,req.user.id]);if(!rows[0])return res.status(404).json({error:'Product not found'});res.json(rows[0]);}));
app.delete('/api/products/:id',asyncRoute(async(req,res)=>{const {rowCount}=await pool.query('DELETE FROM products WHERE id=$1 AND user_id=$2',[positiveId(req.params.id),req.user.id]);if(!rowCount)return res.status(404).json({error:'Product not found'});res.status(204).end();}));

app.get('/api/sales',asyncRoute(async(req,res)=>{const {rows}=await pool.query(`SELECT s.id,s.customer_id,s.product_id,s.quantity,s.amount,s.sold_at,c.name AS customer_name,p.name AS product_name FROM sales s JOIN customers c ON c.id=s.customer_id JOIN products p ON p.id=s.product_id WHERE s.user_id=$1 ORDER BY s.sold_at DESC`,[req.user.id]);res.json(rows);}));
app.post('/api/sales',asyncRoute(async(req,res)=>{const customerId=positiveId(req.body?.customer_id),productId=positiveId(req.body?.product_id),quantity=Number(req.body?.quantity);if(!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000)throw Object.assign(new Error('Quantity must be a positive whole number'),{status:400});const {rows}=await pool.query('SELECT price FROM products WHERE id=$1 AND user_id=$2',[productId,req.user.id]);if(!rows[0])return res.status(404).json({error:'Product not found'});const customer=await pool.query('SELECT id FROM customers WHERE id=$1 AND user_id=$2',[customerId,req.user.id]);if(!customer.rowCount)return res.status(404).json({error:'Customer not found'});const unitPrice=Number(rows[0].price),amount=unitPrice*quantity;const {rows:created}=await pool.query('INSERT INTO sales(user_id,customer_id,product_id,quantity,unit_price,amount) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,customer_id,product_id,quantity,amount,sold_at',[req.user.id,customerId,productId,quantity,unitPrice,amount]);res.status(201).json(created[0]);}));
app.delete('/api/sales/:id',asyncRoute(async(req,res)=>{const {rowCount}=await pool.query('DELETE FROM sales WHERE id=$1 AND user_id=$2',[positiveId(req.params.id),req.user.id]);if(!rowCount)return res.status(404).json({error:'Sale not found'});res.status(204).end();}));

app.get('/api/dashboard',asyncRoute(async(req,res)=>{
  const uid=req.user.id;
  const [totals,monthly,stagesResult,byCategory,topProducts]=await Promise.all([
    pool.query(`SELECT COALESCE(SUM(amount),0) AS total_revenue,COUNT(*)::int AS total_sales,COALESCE(SUM(quantity),0)::int AS products_sold,(SELECT COUNT(*)::int FROM customers WHERE user_id=$1) AS total_customers,(SELECT COUNT(*)::int FROM leads WHERE user_id=$1) AS total_leads,(SELECT COUNT(*)::int FROM leads WHERE user_id=$1 AND converted=TRUE) AS converted_leads,COALESCE((SELECT SUM(expected_value) FROM leads WHERE user_id=$1 AND converted=FALSE AND stage NOT IN ('Won','Lost')),0) AS pipeline_value FROM sales WHERE user_id=$1`,[uid]),
    pool.query(`SELECT TO_CHAR(DATE_TRUNC('month',sold_at),'YYYY-MM') AS month,SUM(amount) AS revenue FROM sales WHERE user_id=$1 AND sold_at >= DATE_TRUNC('month',NOW()) - INTERVAL '11 months' GROUP BY 1 ORDER BY 1`,[uid]),
    pool.query(`SELECT stage,COUNT(*)::int AS count FROM leads WHERE user_id=$1 GROUP BY stage ORDER BY CASE stage WHEN 'New' THEN 1 WHEN 'Contacted' THEN 2 WHEN 'Negotiation' THEN 3 WHEN 'Won' THEN 4 ELSE 5 END`,[uid]),
    pool.query(`SELECT COALESCE(cat.name,'Uncategorized') AS category,SUM(s.amount) AS revenue FROM sales s JOIN products p ON p.id=s.product_id LEFT JOIN categories cat ON cat.id=p.category_id AND cat.user_id=p.user_id WHERE s.user_id=$1 GROUP BY 1 ORDER BY revenue DESC`,[uid]),
    pool.query(`SELECT p.name AS product,SUM(s.quantity)::int AS quantity FROM sales s JOIN products p ON p.id=s.product_id WHERE s.user_id=$1 GROUP BY p.id,p.name ORDER BY quantity DESC LIMIT 8`,[uid]),
  ]);
  const t=totals.rows[0],totalLeads=Number(t.total_leads),convertedLeads=Number(t.converted_leads);
  res.json({totalRevenue:Number(t.total_revenue),totalSales:Number(t.total_sales),productsSold:Number(t.products_sold),totalCustomers:Number(t.total_customers),totalLeads,convertedLeads,conversionRate:totalLeads?Number(((convertedLeads/totalLeads)*100).toFixed(1)):0,pipelineValue:Number(t.pipeline_value),monthlyRevenue:monthly.rows.map(r=>({month:r.month,revenue:Number(r.revenue)})),leadsByStage:stages.map(stage=>({stage,count:Number(stagesResult.rows.find(r=>r.stage===stage)?.count||0)})),salesByCategory:byCategory.rows.map(r=>({category:r.category,revenue:Number(r.revenue)})),topProducts:topProducts.rows.map(r=>({product:r.product,quantity:Number(r.quantity)}))});
}));

function exportWorkbook(res, filename, sheetName, columns, rows) {
  const buffer = createWorkbookBuffer(sheetName, columns, rows);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
}
app.get('/api/export/customers',asyncRoute(async(req,res)=>{const {rows}=await pool.query(`SELECT c.name,c.phone,c.email,COALESCE(cat.name,'') AS category,c.created_at FROM customers c LEFT JOIN categories cat ON cat.id=c.category_id AND cat.user_id=c.user_id WHERE c.user_id=$1 ORDER BY c.created_at DESC`,[req.user.id]);await exportWorkbook(res,'customers.xlsx','Customers',[{header:'Name',key:'name',width:28},{header:'Phone',key:'phone',width:20},{header:'Email',key:'email',width:34},{header:'Category',key:'category',width:22},{header:'Added',key:'created_at',width:24}],rows);}));
app.get('/api/export/leads',asyncRoute(async(req,res)=>{const {rows}=await pool.query('SELECT name,phone,email,expected_value,stage,converted,created_at FROM leads WHERE user_id=$1 ORDER BY created_at DESC',[req.user.id]);await exportWorkbook(res,'leads.xlsx','Leads',[{header:'Name',key:'name',width:28},{header:'Phone',key:'phone',width:20},{header:'Email',key:'email',width:34},{header:'Expected Value',key:'expected_value',width:20},{header:'Stage',key:'stage',width:18},{header:'Converted',key:'converted',width:14},{header:'Added',key:'created_at',width:24}],rows);}));
app.get('/api/export/sales',asyncRoute(async(req,res)=>{const {rows}=await pool.query('SELECT c.name AS customer,p.name AS product,s.quantity,s.unit_price,s.amount,s.sold_at FROM sales s JOIN customers c ON c.id=s.customer_id JOIN products p ON p.id=s.product_id WHERE s.user_id=$1 ORDER BY s.sold_at DESC',[req.user.id]);await exportWorkbook(res,'sales.xlsx','Sales',[{header:'Customer',key:'customer',width:28},{header:'Product',key:'product',width:28},{header:'Quantity',key:'quantity',width:14},{header:'Unit Price',key:'unit_price',width:18},{header:'Amount',key:'amount',width:18},{header:'Sold At',key:'sold_at',width:24}],rows);}));

app.use((req,res)=>res.status(404).json({error:'API route not found'}));
app.use((err,req,res,_next)=>{
  if(err.code==='23505')return res.status(409).json({error:'A record with that name already exists.'});
  if(err.code==='23503')return res.status(400).json({error:'The selected related record does not exist.'});
  if(err.type==='entity.parse.failed')return res.status(400).json({error:'Request body must be valid JSON.'});
  if(err.type==='entity.too.large')return res.status(413).json({error:'Request body is too large.'});
  console.error(err);
  res.status(err.status||500).json({error:err.status?err.message:'An unexpected server error occurred.'});
});

async function start() {
  await pool.query(schema);
  app.listen(PORT,'0.0.0.0',()=>console.log(`SalesflowCRM API listening on port ${PORT}`));
}
start().catch(error=>{console.error('Could not start the API:',error);process.exit(1);});

process.on('SIGTERM',async()=>{await pool.end();process.exit(0);});
process.on('SIGINT',async()=>{await pool.end();process.exit(0);});
