import * as dashboardModel from '../models/dashboardModel.js';
import { stages } from '../utils/validation.js';

export async function summary(req, res) {
  const data = await dashboardModel.getSummary(req.user.id);
  const totals = data.totals;
  const totalLeads = Number(totals.total_leads);
  const convertedLeads = Number(totals.converted_leads);
  res.json({
    totalRevenue: Number(totals.total_revenue), totalSales: Number(totals.total_sales),
    productsSold: Number(totals.products_sold), totalCustomers: Number(totals.total_customers),
    totalLeads, convertedLeads,
    conversionRate: totalLeads ? Number(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0,
    pipelineValue: Number(totals.pipeline_value),
    monthlyRevenue: data.monthly.map((row) => ({ month: row.month, revenue: Number(row.revenue) })),
    leadsByStage: stages.map((stage) => ({ stage, count: Number(data.stages.find((row) => row.stage === stage)?.count || 0) })),
    salesByCategory: data.categories.map((row) => ({ category: row.category, revenue: Number(row.revenue) })),
    topProducts: data.products.map((row) => ({ product: row.product, quantity: Number(row.quantity) })),
  });
}
