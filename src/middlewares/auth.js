import User from '../models/User.js';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Loads user from JWT Bearer token. Attaches req.auth = { userId, username, role }
 */
export async function authenticate(req, res, next) {
  try {
    const h = req.headers.authorization;
    if (!h || !h.startsWith('Bearer ')) {
      return res.status(401).send('Unauthorized');
    }
    const token = h.slice(7);
    const decoded = verifyAccessToken(token);
    const username = decoded.sub;
    let userId = decoded.userId;
    let role = decoded.role;
    if (userId == null || !role) {
      const user = await User.findOne({ username });
      if (!user) return res.status(401).send('Unauthorized');
      userId = user.idUser;
      role = user.roleName;
    }
    req.auth = { userId: Number(userId), username, role };
    next();
  } catch {
    return res.status(401).send('Unauthorized');
  }
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).send('Unauthorized');
    if (!roles.includes(req.auth.role)) return res.status(403).send('Forbidden');
    next();
  };
}
