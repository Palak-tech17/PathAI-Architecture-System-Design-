const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../config/database');
const env = require('../../config/env');
const { SignupBodySchema, LoginBodySchema } = require('../../validation/schemas');

function generateToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

const crypto = require('crypto');

async function signup(req, res, next) {
  try {
    const body = SignupBodySchema.parse(req.body);

    const existing = await db('users').where('email', body.email).first();
    if (existing) {
      return res.status(409).json({ error: 'EMAIL_IN_USE', message: 'An account with this email already exists.' });
    }

    const password_hash = await bcrypt.hash(body.password, 12);
    const userId = crypto.randomUUID();
    await db('users').insert({
      id: userId,
      email: body.email,
      password_hash,
      display_name: body.display_name || null,
    });

    const user = { id: userId, email: body.email, display_name: body.display_name || null };
    const token = generateToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}


async function login(req, res, next) {
  try {
    const body = LoginBodySchema.parse(req.body);

    const user = await db('users').where('email', body.email).first();
    if (!user) {
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(body.password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    res.json({ token, user: { id: user.id, email: user.email, display_name: user.display_name } });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await db('users')
      .where('id', req.user.id)
      .select('id', 'email', 'display_name', 'created_at')
      .first();
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: 'User not found.' });
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

module.exports = { signup, login, me };
