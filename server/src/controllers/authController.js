import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/auth.js';
import * as authModel from '../models/authModel.js';
import { AppError } from '../utils/errors.js';
import { text } from '../utils/validation.js';

function issueToken(user) {
  return jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
}

export async function register(req, res) {
  const username = text(req.body?.username, 'Username', 30, true).toLowerCase();
  const password = req.body?.password;
  if (!/^[a-z0-9_]{3,30}$/.test(username)) {
    throw new AppError('Username must be 3 to 30 characters and use only letters, numbers, or underscores.', 400);
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    throw new AppError('Password must be between 6 and 128 characters.', 400);
  }
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await authModel.createUser(username, passwordHash);
    res.status(201).json({ user, token: issueToken(user) });
  } catch (error) {
    if (error.code === '23505') throw new AppError('That username is already registered.', 409);
    throw error;
  }
}

export async function login(req, res) {
  const username = text(req.body?.username, 'Username', 30, true).toLowerCase();
  const password = req.body?.password;
  if (typeof password !== 'string' || password.length > 128) {
    throw new AppError('Invalid username or password.', 401);
  }
  const record = await authModel.findUserByUsername(username);
  if (!record || !(await bcrypt.compare(password, record.password_hash))) {
    throw new AppError('Invalid username or password.', 401);
  }
  const user = { id: record.id, username: record.username };
  res.json({ user, token: issueToken(user) });
}

export function currentUser(req, res) {
  res.json({ user: { id: req.user.id, username: req.user.username } });
}
