import { AppError } from './errors.js';

export const stages = ['New', 'Contacted', 'Negotiation', 'Won', 'Lost'];

export function text(value, field, max = 120, required = false) {
  const result = typeof value === 'string' ? value.trim() : '';
  if (required && !result) throw new AppError(`${field} is required`, 400);
  if (result.length > max) throw new AppError(`${field} must be ${max} characters or fewer`, 400);
  return result;
}

export function money(value, field, { required = false } = {}) {
  if ((value === '' || value == null) && !required) return 0;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 999999999999) {
    throw new AppError(`${field} must be a valid non-negative amount`, 400);
  }
  return amount;
}

export function positiveId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new AppError('Invalid record id', 400);
  return id;
}

export function nullableId(value) {
  return value == null || value === '' ? null : positiveId(value);
}

export function validateStage(stage) {
  if (!stages.includes(stage)) throw new AppError(`Stage must be one of: ${stages.join(', ')}`, 400);
  return stage;
}

export function quantity(value) {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1_000_000) {
    throw new AppError('Quantity must be a positive whole number', 400);
  }
  return amount;
}
