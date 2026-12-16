const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../lib/config');

/** Requires a valid "Authorization: Bearer <jwt>" header. Sets req.auth. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    req.auth = jwt.verify(header.slice(7), jwtSecret);
    return next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}

/** Returns 404 for malformed MongoDB ids instead of a 500 CastError. */
function validObjectId(param = 'id') {
  return (req, res, next) =>
    /^[a-f\d]{24}$/i.test(req.params[param]) ? next() : res.status(404).json({ error: 'Not found.' });
}

module.exports = { requireAuth, validObjectId };
