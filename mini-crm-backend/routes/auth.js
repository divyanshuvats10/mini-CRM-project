const express = require('express');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/user');
const { jwtSecret, googleClientId } = require('../lib/config');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const client = new OAuth2Client(googleClientId);

const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, picture: u.picture });

// Exchange a Google ID token (from @react-oauth/google) for our own JWT.
router.post('/google-jwt', async (req, res) => {
  const { credential } = req.body || {};
  if (!credential) return res.status(400).json({ error: 'Missing Google credential.' });
  if (!googleClientId) return res.status(503).json({ error: 'Google sign-in is not configured on the server.' });

  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: googleClientId });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: 'Google sign-in could not be verified.' });
  }

  const user = await User.findOneAndUpdate(
    { googleId: payload.sub },
    { name: payload.name, email: payload.email, picture: payload.picture },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  const token = jwt.sign({ userId: String(user._id), email: user.email }, jwtSecret, { expiresIn: '24h' });
  res.json({ user: publicUser(user), token });
});

router.get('/user-jwt', requireAuth, async (req, res) => {
  const user = await User.findById(req.auth.userId);
  res.json({ user: user ? publicUser(user) : null });
});

// JWTs are stateless; the client drops its token. Kept so old clients don't error.
router.post('/logout', (req, res) => res.json({ success: true }));

module.exports = router;
