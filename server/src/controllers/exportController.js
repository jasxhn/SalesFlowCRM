import * as exportModel from '../models/exportModel.js';
import { createWorkbookBuffer } from '../xlsx.js';

function sendWorkbook(res, filename, sheetName, columns, rows) {
  const buffer = createWorkbookBuffer(sheetName, columns, rows);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
}

export async function customers(req, res) {
  const rows = await exportModel.customers(req.user.id);
  sendWorkbook(res, 'customers.xlsx', 'Customers', [
    { header: 'Name', key: 'name', width: 28 }, { header: 'Phone', key: 'phone', width: 20 },
    { header: 'Email', key: 'email', width: 34 }, { header: 'Category', key: 'category', width: 22 },
    { header: 'Added', key: 'created_at', width: 24 },
  ], rows);
}
export async function leads(req, res) {
  const rows = await exportModel.leads(req.user.id);
  sendWorkbook(res, 'leads.xlsx', 'Leads', [
    { header: 'Name', key: 'name', width: 28 }, { header: 'Phone', key: 'phone', width: 20 },
    { header: 'Email', key: 'email', width: 34 }, { header: 'Expected Value', key: 'expected_value', width: 20 },
    { header: 'Stage', key: 'stage', width: 18 }, { header: 'Converted', key: 'converted', width: 14 },
    { header: 'Added', key: 'created_at', width: 24 },
  ], rows);
}
export async function sales(req, res) {
  const rows = await exportModel.sales(req.user.id);
  sendWorkbook(res, 'sales.xlsx', 'Sales', [
    { header: 'Customer', key: 'customer', width: 28 }, { header: 'Product', key: 'product', width: 28 },
    { header: 'Quantity', key: 'quantity', width: 14 }, { header: 'Unit Price', key: 'unit_price', width: 18 },
    { header: 'Amount', key: 'amount', width: 18 }, { header: 'Sold At', key: 'sold_at', width: 24 },
  ], rows);
}
