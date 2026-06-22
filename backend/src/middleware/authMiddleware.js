import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'delhi_jansamadhan_secret_key_2026';

/**
 * Authenticates requests and extracts user credentials from JWT headers.
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Expecting "Bearer <token>"

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication token required.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
}

/**
 * Validates if the authenticated user has one of the allowed roles.
 */
export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Unauthorized. Access restricted to role: ${allowedRoles.join(' or ')}`
      });
    }

    next();
  };
}
