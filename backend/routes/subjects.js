import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect, hodOnly } from '../middleware/auth.js';

const router = express.Router();

// Apply protection and HOD-only middleware to all routes
router.use(protect);
router.use(hodOnly);

// @route   GET /api/subjects
// @desc    Get all subjects
// @access  Private, HOD only
router.get('/', async (req, res) => {
  try {
    const Subject = (await import('../models/Subject.js')).default;
    const User = (await import('../models/User.js')).default;

    const subjects = await Subject.find()
      .populate('teacherId', 'id name email')
      .sort({ name: 1 });

    res.json({
      success: true,
      count: subjects.length,
      subjects
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/subjects/:id
// @desc    Get single subject
// @access  Private, HOD only
router.get('/:id', async (req, res) => {
  try {
    const Subject = (await import('../models/Subject.js')).default;
    const User = (await import('../models/User.js')).default;

    const subject = await Subject.findById(req.params.id)
      .populate('teacherId', 'id name email');

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    res.json({
      success: true,
      subject
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/subjects
// @desc    Create a new subject
// @access  Private, HOD only
router.post('/', [
  body('name', 'Subject name is required').notEmpty(),
  body('weeklyLectures', 'Weekly lectures count is required').isInt({ min: 1, max: 30 }),
  body('teacherId', 'Teacher is required').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array()
    });
  }

  const { name, weeklyLectures, teacherId } = req.body;

  try {
    const Subject = (await import('../models/Subject.js')).default;
    const User = (await import('../models/User.js')).default;

    // Verify the teacher exists and is a teacher
    const teacher = await User.findOne({
      _id: teacherId,
      role: 'teacher'
    });

    if (!teacher) {
      return res.status(400).json({
        success: false,
        message: 'Invalid teacher selected'
      });
    }

    // Check if subject name already exists
    const subjectExists = await Subject.findOne({ name });

    if (subjectExists) {
      return res.status(400).json({
        success: false,
        message: 'Subject with this name already exists'
      });
    }

    // Create subject
    const subject = await Subject.create({
      name,
      weeklyLectures: parseInt(weeklyLectures),
      teacherId
    });

    // Populate the teacher data
    await subject.populate('teacherId', 'id name email');

    res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      subject
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/subjects/:id
// @desc    Update subject
// @access  Private, HOD only
router.put('/:id', [
  body('name', 'Subject name is required').notEmpty(),
  body('weeklyLectures', 'Weekly lectures count is required').isInt({ min: 1, max: 30 }),
  body('teacherId', 'Teacher is required').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array()
    });
  }

  const { name, weeklyLectures, teacherId } = req.body;

  try {
    const Subject = (await import('../models/Subject.js')).default;
    const User = (await import('../models/User.js')).default;

    // Check if subject exists
    const existingSubject = await Subject.findById(req.params.id);

    if (!existingSubject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    // Verify the teacher exists and is a teacher
    const teacher = await User.findOne({
      _id: teacherId,
      role: 'teacher'
    });

    if (!teacher) {
      return res.status(400).json({
        success: false,
        message: 'Invalid teacher selected'
      });
    }

    // Check if subject name already exists (excluding current subject)
    const nameExists = await Subject.findOne({
      name,
      _id: { $ne: req.params.id }
    });

    if (nameExists) {
      return res.status(400).json({
        success: false,
        message: 'Subject with this name already exists'
      });
    }

    // Update subject
    const subject = await Subject.findByIdAndUpdate(
      req.params.id,
      {
        name,
        weeklyLectures: parseInt(weeklyLectures),
        teacherId
      },
      { new: true }
    );

    // Populate the teacher data
    await subject.populate('teacherId', 'id name email');

    res.json({
      success: true,
      message: 'Subject updated successfully',
      subject
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/subjects/:id
// @desc    Delete subject
// @access  Private, HOD only
router.delete('/:id', async (req, res) => {
  try {
    const Subject = (await import('../models/Subject.js')).default;

    const subject = await Subject.findByIdAndDelete(req.params.id);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    res.json({
      success: true,
      message: 'Subject deleted successfully'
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