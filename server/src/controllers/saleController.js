import * as productModel from '../models/productModel.js';
import * as saleModel from '../models/saleModel.js';
import { AppError } from '../utils/errors.js';
import { positiveId, quantity } from '../utils/validation.js';

export async function list(req, res) { res.json(await saleModel.list(req.user.id)); }
export async function create(req, res) {
  const customerId = positiveId(req.body?.customer_id);
  const productId = positiveId(req.body?.product_id);
  const count = quantity(req.body?.quantity);
  const product = await productModel.findPrice(req.user.id, productId);
  if (!product) throw new AppError('Product not found', 404);
  if (!await saleModel.customerExists(req.user.id, customerId)) throw new AppError('Customer not found', 404);
  const unitPrice = Number(product.price);
  const amount = unitPrice * count;
  if (!Number.isFinite(amount) || amount > 99999999999999.99) throw new AppError('Sale amount is too large', 400);
  const sale = await saleModel.create(req.user.id, { customerId, productId, quantity: count, unitPrice, amount });
  res.status(201).json(sale);
}
export async function remove(req, res) {
  if (!await saleModel.remove(req.user.id, positiveId(req.params.id))) throw new AppError('Sale not found', 404);
  res.status(204).end();
}
