import jwt from 'jsonwebtoken';
import logger from './logger.js';
import User from '../models/User.js';

// Generate JWT token (non-expiring as per requirements)
export const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    // No expiresIn option - token will not expire
  );
};

// Protect routes middleware
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, no token'
        });
      }

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from the token
      const user = await User.findById(decoded.userId).select('id name email role createdAt updatedAt');

      if (!user) {
        logger.warn('User not found for token', { userId: decoded.userId });
        return res.status(401).json({
          success: false,
          message: 'Not authorized, user not found'
        });
      }

      req.user = user;
      next();
    } catch (error) {
      logger.error('Token verification failed', {
        error: error.message,
        token: token ? 'present' : 'missing'
      });

      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, invalid token'
        });
      }

      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, token expired'
        });
      }

      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed'
      });
    }
  } else {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token'
    });
  }
};

// HOD only middleware
export const hodOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized'
    });
  }

  if (req.user.role === 'hod') {
    next();
  } else {
    logger.warn('Access denied - HOD only', {
      userId: req.user.id,
      userRole: req.user.role,
      endpoint: req.originalUrl
    });

    return res.status(403).json({
      success: false,
      message: 'Access denied. HOD only.'
    });
  }
};

// Teacher only middleware
export const teacherOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized'
    });
  }

  if (req.user.role === 'teacher') {
    next();
  } else {
    logger.warn('Access denied - Teachers only', {
      userId: req.user.id,
      userRole: req.user.role,
      endpoint: req.originalUrl
    });

    return res.status(403).json({
      success: false,
      message: 'Access denied. Teachers only.'
    });
  }
};

// Optional authentication middleware (doesn't fail if no token)
export const optionalAuth = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];

      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('id name email role createdAt updatedAt');

        if (user) {
          req.user = user;
        }
      }
    } catch (error) {
      // Silently fail for optional auth
      logger.debug('Optional auth failed', { error: error.message });
    }
  }

  next();
};