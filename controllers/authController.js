const jwt = require('jsonwebtoken');
const User = require('../models/User');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ success: false, error: 'name, email and password are required.' });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) {
      return res
        .status(409)
        .json({ success: false, error: 'Email already registered.' });
    }

    const user = await User.create({ name, email, password });
    const token = signToken(user._id);
    return res
      .status(201)
      .json({ success: true, token, user: user.toSafeObject() });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, error: 'email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res
        .status(401)
        .json({ success: false, error: 'Invalid credentials.' });
    }

    const token = signToken(user._id);
    return res.json({ success: true, token, user: user.toSafeObject() });
  } catch (err) {
    return next(err);
  }
};

const getMe = async (req, res) => {
  // req.user is attached by `protect` (password excluded).
  return res.json({
    success: true,
    user: req.user.toSafeObject
      ? req.user.toSafeObject()
      : { id: req.user._id, name: req.user.name, email: req.user.email },
  });
};

const logout = async (_req, res) => {
  // JWTs are stateless — logout is a client-side action (discard the token).
  return res.json({
    success: true,
    message: 'Logged out. Discard the JWT on the client.',
  });
};

module.exports = { register, login, getMe, logout };