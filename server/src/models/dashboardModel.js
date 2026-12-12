import { pool } from '../config/database.js';

export async function getSummary(userId) {
  const [totals, monthly, stages, categories, products] = await Promise.all([
    pool.query(`SELECT COALESCE(SUM(amount),0) AS total_revenue,COUNT(*)::int AS total_sales,
      COALESCE(SUM(quantity),0)::int AS products_sold,
      (SELECT COUNT(*)::int FROM customers WHERE user_id=$1) AS total_customers,
      (SELECT COUNT(*)::int FROM leads WHERE user_id=$1) AS total_leads,
      (SELECT COUNT(*)::int FROM leads WHERE user_id=$1 AND converted=TRUE) AS converted_leads,
      COALESCE((SELECT SUM(expected_value) FROM leads WHERE user_id=$1 AND converted=FALSE
      AND stage NOT IN ('Won','Lost')),0) AS pipeline_value FROM sales WHERE user_id=$1`, [userId]),
    pool.query(`SELECT TO_CHAR(DATE_TRUNC('month',sold_at),'YYYY-MM') AS month,SUM(amount) AS revenue
      FROM sales WHERE user_id=$1 AND sold_at >= DATE_TRUNC('month',NOW()) - INTERVAL '11 months'
      GROUP BY 1 ORDER BY 1`, [userId]),
    pool.query(`SELECT stage,COUNT(*)::int AS count FROM leads WHERE user_id=$1 GROUP BY stage
      ORDER BY CASE stage WHEN 'New' THEN 1 WHEN 'Contacted' THEN 2 WHEN 'Negotiation' THEN 3 WHEN 'Won' THEN 4 ELSE 5 END`, [userId]),
    pool.query(`SELECT COALESCE(cat.name,'Uncategorized') AS category,SUM(s.amount) AS revenue
      FROM sales s JOIN products p ON p.id=s.product_id
      LEFT JOIN categories cat ON cat.id=p.category_id AND cat.user_id=p.user_id
      WHERE s.user_id=$1 GROUP BY 1 ORDER BY revenue DESC`, [userId]),
    pool.query(`SELECT p.name AS product,SUM(s.quantity)::int AS quantity FROM sales s
      JOIN products p ON p.id=s.product_id WHERE s.user_id=$1 GROUP BY p.id,p.name
      ORDER BY quantity DESC LIMIT 8`, [userId]),
  ]);
  return { totals: totals.rows[0], monthly: monthly.rows, stages: stages.rows, categories: categories.rows, products: products.rows };
}
