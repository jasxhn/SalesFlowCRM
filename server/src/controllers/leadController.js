import * as categoryModel from '../models/categoryModel.js';
import * as leadModel from '../models/leadModel.js';
import { AppError } from '../utils/errors.js';
import { money, nullableId, positiveId, text, validateStage } from '../utils/validation.js';

function leadInput(body = {}) {
  return {
    name: text(body.name, 'Name', 120, true), phone: text(body.phone, 'Phone', 40),
    email: text(body.email, 'Email', 254), expected: money(body.expected_value, 'Expected value'),
    stage: validateStage(body.stage || 'New'),
  };
}
export async function list(req, res) {
  const stage = String(req.query.stage || '');
  res.json(await leadModel.list(req.user.id, String(req.query.search || '').trim(), stage));
}
export async function create(req, res) {
  res.status(201).json(await leadModel.create(req.user.id, leadInput(req.body)));
}
export async function update(req, res) {
  const lead = await leadModel.update(req.user.id, positiveId(req.params.id), leadInput(req.body));
  if (!lead) throw new AppError('Lead not found', 404);
  res.json(lead);
}
export async function updateStage(req, res) {
  const lead = await leadModel.updateStage(req.user.id, positiveId(req.params.id), validateStage(req.body?.stage));
  if (!lead) throw new AppError('Lead not found', 404);
  res.json(lead);
}
export async function remove(req, res) {
  if (!await leadModel.remove(req.user.id, positiveId(req.params.id))) throw new AppError('Lead not found', 404);
  res.status(204).end();
}
export async function convert(req, res) {
  const categoryId = nullableId(req.body?.category_id);
  if (categoryId != null && !await categoryModel.belongsToUser(req.user.id, categoryId)) {
    throw new AppError('Category not found', 404);
  }
  const customer = await leadModel.convert(req.user.id, positiveId(req.params.id), categoryId);
  res.status(201).json({ customer });
}
