// payment-service/src/middlewares/serviceAuth.middleware.js
import jwt from 'jsonwebtoken';

export const verifyServiceJWT = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader) return res.status(401).json({ message: 'Missing Authorization' });
    const token = authHeader.replace('Bearer ', '');

    const decoded = jwt.verify(token, process.env.SERVICE_TOKEN_SECRET);
    if (!decoded.serviceName) {
      return res.status(403).json({ message: 'Invalid service token: missing serviceName' });
    }
    
    const allowedServices = ['payment-service','score-engine'];
    if (!allowedServices.includes(decoded.serviceName)) {
        return res.status(403).json({ message: 'Service not allowed' });
      }
  

    req.service = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired service token' });
  }
};
