import express from 'express';
import argon2 from 'argon2';
import { z } from 'zod';
import { protect, hodOnly } from '../middleware/auth.js';
import logger from '../middleware/logger.js';

const router = express.Router();

// Validation schemas
const createTeacherSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

const updateTeacherSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().email('Invalid email format')
});

// Apply protection and HOD-only middleware to all routes
router.use(protect);
router.use(hodOnly);

// @route   GET /api/teachers
// @desc    Get all teachers
// @access  Private, HOD only
router.get('/', async (req, res, next) => {
  try {
    const User = (await import('../models/User.js')).default;
    const teachers = await User.find({ role: 'teacher' })
      .select('id name email role createdAt updatedAt')
      .sort({ name: 1 });

    res.json({
      success: true,
      count: teachers.length,
      teachers
    });
  } catch (error) {
    logger.error('Get teachers error', {
      error: error.message,
      userId: req.user.id
    });

    next(error);
  }
});

// @route   GET /api/teachers/:id
// @desc    Get single teacher
// @access  Private, HOD only
router.get('/:id', async (req, res, next) => {
  try {
    const teacher = await req.prisma.user.findFirst({
      where: {
        id: req.params.id,
        role: 'TEACHER'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    res.json({
      success: true,
      teacher
    });
  } catch (error) {
    logger.error('Get teacher error', {
      error: error.message,
      teacherId: req.params.id,
      userId: req.user.id
    });

    next(error);
  }
});

// @route   POST /api/teachers
// @desc    Create a new teacher
// @access  Private, HOD only
router.post('/', async (req, res, next) => {
  try {
    // Validate input
    const validatedData = createTeacherSchema.parse(req.body);
    const { name, email, password } = validatedData;

    // Check if teacher already exists
    const existingTeacher = await req.prisma.user.findUnique({
      where: { email }
    });

    if (existingTeacher) {
      return res.status(400).json({
        success: false,
        message: 'Teacher with this email already exists'
      });
    }

    // Hash password with Argon2
    const hashedPassword = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16, // 64 MB
      timeCost: 3,
      parallelism: 1,
    });

    // Create teacher
    const teacher = await req.prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'TEACHER'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    logger.info('Teacher created successfully', {
      teacherId: teacher.id,
      email: teacher.email,
      createdBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully',
      teacher
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(error);
    }

    logger.error('Create teacher error', {
      error: error.message,
      email: req.body.email,
      userId: req.user.id
    });

    next(error);
  }
});

// @route   PUT /api/teachers/:id
// @desc    Update teacher
// @access  Private, HOD only
router.put('/:id', async (req, res, next) => {
  try {
    // Validate input
    const validatedData = updateTeacherSchema.parse(req.body);
    const { name, email } = validatedData;

    // Check if teacher exists
    const existingTeacher = await req.prisma.user.findFirst({
      where: {
        id: req.params.id,
        role: 'TEACHER'
      }
    });

    if (!existingTeacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Check if email is already taken by another teacher
    const emailExists = await req.prisma.user.findFirst({
      where: {
        email,
        role: 'TEACHER',
        id: { not: req.params.id }
      }
    });

    if (emailExists) {
      return res.status(400).json({
        success: false,
        message: 'Email is already taken by another teacher'
      });
    }

    // Update teacher
    const teacher = await req.prisma.user.update({
      where: { id: req.params.id },
      data: {
        name,
        email
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    logger.info('Teacher updated successfully', {
      teacherId: teacher.id,
      email: teacher.email,
      updatedBy: req.user.id
    });

    res.json({
      success: true,
      message: 'Teacher updated successfully',
      teacher
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(error);
    }

    logger.error('Update teacher error', {
      error: error.message,
      teacherId: req.params.id,
      userId: req.user.id
    });

    next(error);
  }
});

// @route   DELETE /api/teachers/:id
// @desc    Delete teacher
// @access  Private, HOD only
router.delete('/:id', async (req, res, next) => {
  try {
    // Use transaction to ensure data consistency
    const result = await req.prisma.$transaction(async (prisma) => {
      // Check if teacher exists and get their data
      const teacher = await prisma.user.findFirst({
        where: {
          id: req.params.id,
          role: 'TEACHER'
        },
        select: {
          id: true,
          name: true,
          email: true,
          subjects: {
            select: { id: true }
          },
          tasks: {
            select: { id: true }
          },
          timetables: {
            select: { id: true }
          },
          timetableSlots: {
            select: { id: true }
          }
        }
      });

      if (!teacher) {
        return { count: 0 };
      }

      // Delete related records first
      if (teacher.subjects.length > 0) {
        await prisma.subject.deleteMany({
          where: { teacherId: req.params.id }
        });
      }

      if (teacher.tasks.length > 0) {
        await prisma.task.deleteMany({
          where: { assignedTo: req.params.id }
        });
      }

      if (teacher.timetables.length > 0) {
        await prisma.timetable.deleteMany({
          where: { createdBy: req.params.id }
        });
      }

      if (teacher.timetableSlots.length > 0) {
        await prisma.timetableSlot.deleteMany({
          where: { teacherId: req.params.id }
        });
      }

      // Finally delete the teacher
      await prisma.user.delete({
        where: { id: req.params.id }
      });

      return { count: 1, teacher };
    });

    if (result.count === 0) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    logger.info('Teacher deleted successfully', {
      teacherId: req.params.id,
      teacherEmail: result.teacher.email,
      deletedBy: req.user.id,
      relatedRecordsDeleted: {
        subjects: result.teacher.subjects.length,
        tasks: result.teacher.tasks.length,
        timetables: result.teacher.timetables.length,
        timetableSlots: result.teacher.timetableSlots.length
      }
    });

    res.json({
      success: true,
      message: 'Teacher deleted successfully'
    });
  } catch (error) {
    logger.error('Delete teacher error', {
      error: error.message,
      teacherId: req.params.id,
      userId: req.user.id
    });

    next(error);
  }
});

export default router;