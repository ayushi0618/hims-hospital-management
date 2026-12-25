const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getCookieToken } = require('../utils/authCookie');

// protect: route needs a valid Bearer token. Attaches req.user.
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = getCookieToken(req) || (header.startsWith('Bearer ') ? header.split(' ')[1] : null);
  if (!token) {
    return res.status(401).json({ message: 'Not authorised, no token' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.authToken = token;
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ message: 'User no longer exists' });
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Token invalid or expired' });
  }
}

// authorize('admin'): only listed roles may continue.
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Role ${req.user.role} cannot do this` });
    }
    return next();
  };
}

module.exports = { protect, authorize };
