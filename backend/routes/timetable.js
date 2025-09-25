import express from 'express';
import { body, validationResult } from 'express-validator';
import TimetableGenerator from '../utils/timetableGenerator.js';
import { protect, hodOnly } from '../middleware/auth.js';

const router = express.Router();

// Apply protection and HOD-only middleware to all routes
router.use(protect);
router.use(hodOnly);

// @route   POST /api/timetable/generate
// @desc    Generate new timetable with constraints
// @access  Private, HOD only
router.post('/generate', [
  body('workingDays', 'Working days must be an array').isArray(),
  body('startTime', 'Start time is required').notEmpty(),
  body('endTime', 'End time is required').notEmpty(),
  body('lectureDuration', 'Lecture duration must be a number').isInt({ min: 30, max: 180 }),
  body('maxLecturesPerDay', 'Max lectures per day must be a number').isInt({ min: 1, max: 8 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array()
    });
  }

  const {
    workingDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    startTime = '09:00',
    endTime = '17:00',
    lectureDuration = 60,
    lunchBreak = { start: '12:00', duration: 60 },
    maxLecturesPerDay = 4
  } = req.body;

  try {
    const Subject = (await import('../models/Subject.js')).default;
    const User = (await import('../models/User.js')).default;

    // Get all subjects with teachers
    const subjects = await Subject.find()
      .populate('teacherId', 'id name email');

    if (subjects.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No subjects found. Please create subjects first.'
      });
    }

    // Get all teachers
    const teachers = await User.find({ role: 'teacher' })
      .select('id name email');

    // Create timetable generator with constraints
    const generator = new TimetableGenerator({
      workingDays,
      startTime,
      endTime,
      lectureDuration,
      lunchBreak,
      maxLecturesPerDay
    });

    // Generate timetable
    const result = await generator.generateTimetable(subjects, teachers);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message
      });
    }

    // Save timetable to database
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1); // Start of week (Monday)

    const Timetable = (await import('../models/Timetable.js')).default;

    const timetable = await Timetable.create({
      weekStart,
      createdBy: req.user.id,
      constraints: {
        workingDays,
        startTime,
        endTime,
        lectureDuration,
        lunchBreak,
        maxLecturesPerDay
      },
      slots: result.assignments.map(assignment => ({
        day: assignment.day,
        time: `${assignment.startTime}-${assignment.endTime}`,
        subjectId: assignment.subjectId,
        teacherId: assignment.teacherId,
        room: assignment.room
      }))
    });

    // Populate the data
    await timetable.populate('createdBy', 'id name email');
    await timetable.populate('slots.subjectId', 'id name');
    await timetable.populate('slots.teacherId', 'id name email');

    res.status(201).json({
      success: true,
      message: 'Timetable generated successfully',
      timetable
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating timetable'
    });
  }
});

// @route   GET /api/timetable
// @desc    Get all timetables
// @access  Private, HOD only
router.get('/', async (req, res) => {
  try {
    const Timetable = (await import('../models/Timetable.js')).default;

    const timetables = await Timetable.find()
      .populate('createdBy', 'id name email')
      .populate('slots.subjectId', 'id name')
      .populate('slots.teacherId', 'id name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: timetables.length,
      timetables
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/timetable/latest
// @desc    Get the latest timetable
// @access  Private, HOD only
router.get('/latest', async (req, res) => {
  try {
    const Timetable = (await import('../models/Timetable.js')).default;

    const timetable = await Timetable.findOne()
      .populate('createdBy', 'id name email')
      .populate('slots.subjectId', 'id name')
      .populate('slots.teacherId', 'id name email')
      .sort({ createdAt: -1 });

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'No timetable found. Please generate a timetable first.'
      });
    }

    res.json({
      success: true,
      timetable
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/timetable/:id
// @desc    Get single timetable
// @access  Private, HOD only
router.get('/:id', async (req, res) => {
  try {
    const Timetable = (await import('../models/Timetable.js')).default;

    const timetable = await Timetable.findById(req.params.id)
      .populate('createdBy', 'id name email')
      .populate('slots.subjectId', 'id name')
      .populate('slots.teacherId', 'id name email');

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found'
      });
    }

    res.json({
      success: true,
      timetable
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/timetable/:id
// @desc    Delete timetable
// @access  Private, HOD only
router.delete('/:id', async (req, res) => {
  try {
    const Timetable = (await import('../models/Timetable.js')).default;

    const timetable = await Timetable.findByIdAndDelete(req.params.id);

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found'
      });
    }

    res.json({
      success: true,
      message: 'Timetable deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/timetable/teacher/:teacherId
// @desc    Get timetable for a specific teacher
// @access  Private
router.get('/teacher/:teacherId', protect, async (req, res) => {
  try {
    const { teacherId } = req.params;

    // Check if user can access this timetable
    if (req.user.role === 'teacher' && req.user.id !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own timetable.'
      });
    }

    const Timetable = (await import('../models/Timetable.js')).default;

    const timetable = await Timetable.findOne()
      .populate('createdBy', 'id name email')
      .populate('slots.subjectId', 'id name')
      .populate('slots.teacherId', 'id name email')
      .sort({ createdAt: -1 });

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'No timetable found'
      });
    }

    // Filter slots for the specific teacher
    timetable.slots = timetable.slots.filter(slot => slot.teacherId._id.toString() === teacherId);

    res.json({
      success: true,
      timetable
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

export default router;