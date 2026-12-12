import * as categoryModel from '../models/categoryModel.js';
import { AppError } from '../utils/errors.js';
import { positiveId, text } from '../utils/validation.js';

export async function list(req, res) { res.json(await categoryModel.list(req.user.id)); }
export async function create(req, res) {
  const category = await categoryModel.create(req.user.id, text(req.body?.name, 'Name', 80, true));
  res.status(201).json(category);
}
export async function update(req, res) {
  const category = await categoryModel.update(req.user.id, positiveId(req.params.id), text(req.body?.name, 'Name', 80, true));
  if (!category) throw new AppError('Category not found', 404);
  res.json(category);
}
export async function remove(req, res) {
  if (!await categoryModel.remove(req.user.id, positiveId(req.params.id))) throw new AppError('Category not found', 404);
  res.status(204).end();
}
