import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { generateToken } from '../middleware/auth.js';
import logger from '../middleware/logger.js';
import User from '../models/User.js';

const router = express.Router();

// Validation schemas
const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['hod', 'teacher'], { required_error: 'Role must be either hod or teacher' })
});

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
});

// @route   POST /api/auth/register
// @desc    Register user (HOD or Teacher)
// @access  Public
router.post('/register', async (req, res, next) => {
  try {
    // Debug: Log the incoming role value
    console.log('Received role value:', req.body.role);

    // Validate input
    const validatedData = registerSchema.parse(req.body);
    const { name, email, password, role } = validatedData;

    // Check if HOD already exists (only first HOD can register)
    const existingHOD = await User.findOne({ role: 'hod' });

    if (existingHOD && role === 'hod') {
      return res.status(403).json({
        success: false,
        message: 'Registration is closed. Only the first HOD can register initially. Teachers can still register.',
        registrationClosed: true
      });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    // Create user (password will be hashed by pre-save hook)
    const user = await User.create({
      name,
      email,
      password,
      role: role.toLowerCase()
    });

    // Generate token
    const token = generateToken(user.id);

    logger.info('User registered successfully', {
      userId: user.id,
      email: user.email,
      role: user.role
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(error);
    }

    logger.error('Registration error', {
      error: error.message,
      email: req.body.email
    });

    next(error);
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res, next) => {
  try {
    // Validate input
    const validatedData = loginSchema.parse(req.body);
    const { email, password } = validatedData;

    // Check if user exists
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password with bcrypt
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      logger.warn('Failed login attempt', {
        email,
        userId: user.id
      });

      return res.status(400).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user.id);

    logger.info('User logged in successfully', {
      userId: user.id,
      email: user.email,
      role: user.role
    });

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(error);
    }

    logger.error('Login error', {
      error: error.message,
      email: req.body.email
    });

    next(error);
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    logger.error('Get current user error', {
      error: error.message,
      userId: req.user?.id
    });

    next(error);
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const updateSchema = z.object({
      name: z.string().min(1, 'Name is required').max(100, 'Name too long').optional(),
      email: z.string().email('Invalid email format').optional()
    });

    const validatedData = updateSchema.parse(req.body);
    const { name, email } = validatedData;

    // Check if email is already taken by another user
    if (email && email !== req.user.email) {
      const existingUser = await User.findOne({ email });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email is already taken'
        });
      }
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      {
        ...(name && { name }),
        ...(email && { email })
      },
      { new: true }
    );

    logger.info('User profile updated', {
      userId: updatedUser.id,
      email: updatedUser.email
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(error);
    }

    logger.error('Update profile error', {
      error: error.message,
      userId: req.user?.id
    });

    next(error);
  }
});

export default router;