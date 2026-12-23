const jwt = require('jsonwebtoken');

const authenticateRequest = (req, res, next) => {
  // 1. Extract Authorization header
  const authHeader = req.headers['authorization'];

  // 2. Extract Bearer token
  const token = authHeader?.split(' ')[1];
    console.log('TOKEN', token)
  if (!token) {
    return res.status(401).json({
      message: 'Access token missing',
    });
  }

  // 3. Verify JWT
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        message: 'Invalid or expired access token' + err,
      });
    }

    // 4. Attach decoded user information
    req.user = decoded;

    // 5. Continue to API
    next();
  });
};

module.exports = { authenticateRequest };