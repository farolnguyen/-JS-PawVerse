import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function signAccessToken(username, payload) {
  return jwt.sign(
    { ...payload },
    config.jwtSecret,
    { subject: username, expiresIn: config.jwtExpirationMs / 1000 }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret);
}
