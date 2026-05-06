// user-service/src/utils/generateServiceToken.js
import jwt from 'jsonwebtoken';

export function generateServiceToken(serviceName = 'score-engine') {
  const payload = { serviceName };
  return jwt.sign(payload, process.env.SERVICE_TOKEN_SECRET, { expiresIn: '1h' });
}



