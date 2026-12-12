import * as categoryModel from '../models/categoryModel.js';
import * as customerModel from '../models/customerModel.js';
import { AppError } from '../utils/errors.js';
import { nullableId, positiveId, text } from '../utils/validation.js';

function customerInput(body = {}) {
  return {
    name: text(body.name, 'Name', 120, true),
    phone: text(body.phone, 'Phone', 40),
    email: text(body.email, 'Email', 254),
    categoryId: nullableId(body.category_id),
  };
}
async function validateCategory(userId, categoryId) {
  if (categoryId != null && !await categoryModel.belongsToUser(userId, categoryId)) {
    throw new AppError('Category not found', 404);
  }
}
export async function list(req, res) {
  res.json(await customerModel.list(req.user.id, String(req.query.search || '').trim()));
}
export async function create(req, res) {
  const input = customerInput(req.body);
  await validateCategory(req.user.id, input.categoryId);
  res.status(201).json(await customerModel.create(req.user.id, input));
}
export async function update(req, res) {
  const input = customerInput(req.body);
  await validateCategory(req.user.id, input.categoryId);
  const customer = await customerModel.update(req.user.id, positiveId(req.params.id), input);
  if (!customer) throw new AppError('Customer not found', 404);
  res.json(customer);
}
export async function remove(req, res) {
  if (!await customerModel.remove(req.user.id, positiveId(req.params.id))) throw new AppError('Customer not found', 404);
  res.status(204).end();
}
