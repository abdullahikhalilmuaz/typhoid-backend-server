const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res
        .status(401)
        .json({ success: false, error: 'Not authorized, token missing.' });
    }

    const token = header.slice('Bearer '.length).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res
        .status(401)
        .json({ success: false, error: 'Not authorized, user not found.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res
      .status(401)
      .json({ success: false, error: 'Not authorized, invalid token.' });
  }
};

module.exports = { protect };