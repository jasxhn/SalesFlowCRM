import * as categoryModel from '../models/categoryModel.js';
import * as productModel from '../models/productModel.js';
import { AppError } from '../utils/errors.js';
import { money, nullableId, positiveId, text } from '../utils/validation.js';

function productInput(body = {}) {
  return { name: text(body.name, 'Name', 120, true), price: money(body.price, 'Price', { required: true }), categoryId: nullableId(body.category_id) };
}
async function validateCategory(userId, categoryId) {
  if (categoryId != null && !await categoryModel.belongsToUser(userId, categoryId)) throw new AppError('Category not found', 404);
}
export async function list(req, res) { res.json(await productModel.list(req.user.id)); }
export async function create(req, res) {
  const input = productInput(req.body); await validateCategory(req.user.id, input.categoryId);
  res.status(201).json(await productModel.create(req.user.id, input));
}
export async function update(req, res) {
  const input = productInput(req.body); await validateCategory(req.user.id, input.categoryId);
  const product = await productModel.update(req.user.id, positiveId(req.params.id), input);
  if (!product) throw new AppError('Product not found', 404);
  res.json(product);
}
export async function remove(req, res) {
  if (!await productModel.remove(req.user.id, positiveId(req.params.id))) throw new AppError('Product not found', 404);
  res.status(204).end();
}
