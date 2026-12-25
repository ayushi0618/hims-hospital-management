const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { setAuthCookie, clearAuthCookie } = require('../utils/authCookie');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = ['admin', 'reception'];

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password || typeof email !== 'string' || typeof password !== 'string' || email.length > 200 || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = signToken(user);
    setAuthCookie(req, res, token); // httpOnly cookie; token in JSON is API-client fallback
    return res.json({ token, user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me — who is logged in (used by the client on refresh)
router.get('/me', protect, (req, res) => {
  if (req.authToken) setAuthCookie(req, res, req.authToken);
  return res.json({ user: publicUser(req.user) });
});

// POST /api/auth/logout — clear the httpOnly auth cookie
router.post('/logout', (req, res) => {
  clearAuthCookie(req, res);
  return res.json({ message: 'Logged out' });
});

// POST /api/auth/register — admin creates staff accounts (no public signup)
router.post('/register', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body || {};
    if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    if (!name || !email || !password || typeof name !== 'string' || name.trim().length > 80 || typeof email !== 'string' || email.length > 200 || !EMAIL_RE.test(email.trim()) || typeof password !== 'string' || password.length < 6 || password.length > 200) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password, role: role || 'reception' });
    return res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
