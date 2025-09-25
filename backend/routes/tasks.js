import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect, hodOnly, teacherOnly } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/tasks
// @desc    Get all tasks (HOD sees all, Teachers see their own)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const Task = (await import('../models/Task.js')).default;
    const User = (await import('../models/User.js')).default;

    let filter = {};

    if (req.user.role === 'teacher') {
      // Teachers can only see their own tasks
      filter.assignedTo = req.user.id;
    }

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'id name email')
      .populate('createdBy', 'id name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/:id
// @desc    Get single task
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const Task = (await import('../models/Task.js')).default;
    const User = (await import('../models/User.js')).default;

    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'id name email')
      .populate('createdBy', 'id name email');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user can access this task
    if (req.user.role === 'teacher' && task.assignedTo._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own tasks.'
      });
    }

    res.json({
      success: true,
      task
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/tasks
// @desc    Create a new task (HOD only)
// @access  Private, HOD only
router.post('/', [
  protect,
  hodOnly,
  body('title', 'Title is required').notEmpty(),
  body('description', 'Description is required').notEmpty(),
  body('assignedTo', 'Assigned teacher is required').notEmpty(),
  body('deadline', 'Deadline is required').isISO8601()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array()
    });
  }

  const { title, description, assignedTo, deadline } = req.body;

  try {
    const Task = (await import('../models/Task.js')).default;
    const User = (await import('../models/User.js')).default;

    // Verify the assigned teacher exists and is a teacher
    const teacher = await User.findOne({
      _id: assignedTo,
      role: 'teacher'
    });

    if (!teacher) {
      return res.status(400).json({
        success: false,
        message: 'Invalid teacher selected'
      });
    }

    // Create task
    const task = await Task.create({
      title,
      description,
      assignedTo,
      deadline: new Date(deadline),
      createdBy: req.user.id,
      status: 'pending'
    });

    // Populate the user data
    await task.populate('assignedTo', 'id name email');
    await task.populate('createdBy', 'id name email');

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/tasks/:id
// @desc    Update task (HOD can update any task, Teachers can only update status)
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const Task = (await import('../models/Task.js')).default;
    const User = (await import('../models/User.js')).default;

    const existingTask = await Task.findById(req.params.id);

    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check permissions
    if (req.user.role === 'teacher') {
      // Teachers can only update their own tasks and only the status
      if (existingTask.assignedTo.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only update your own tasks.'
        });
      }

      // Teachers can only update status
      if (req.body.status && !['pending', 'in-progress', 'completed'].includes(req.body.status.toLowerCase())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status. Must be pending, in-progress, or completed.'
        });
      }

      // Update only status for teachers
      const task = await Task.findByIdAndUpdate(
        req.params.id,
        { status: req.body.status.toLowerCase() },
        { new: true }
      );
      await task.populate('assignedTo', 'id name email');
      await task.populate('createdBy', 'id name email');
    } else {
      // HOD can update any field
      const { title, description, assignedTo, deadline, status } = req.body;

      // Prepare update data
      const updateData = {};
      if (title) updateData.title = title;
      if (description) updateData.description = description;
      if (deadline) updateData.deadline = new Date(deadline);
      if (status) updateData.status = status.toLowerCase();

      if (assignedTo) {
        const teacher = await User.findOne({
          _id: assignedTo,
          role: 'teacher'
        });

        if (!teacher) {
          return res.status(400).json({
            success: false,
            message: 'Invalid teacher selected'
          });
        }
        updateData.assignedTo = assignedTo;
      }

      const task = await Task.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true }
      );
      await task.populate('assignedTo', 'id name email');
      await task.populate('createdBy', 'id name email');
    }

    res.json({
      success: true,
      message: 'Task updated successfully',
      task
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/tasks/:id
// @desc    Delete task (HOD only)
// @access  Private, HOD only
router.delete('/:id', [protect, hodOnly], async (req, res) => {
  try {
    const Task = (await import('../models/Task.js')).default;

    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    res.json({
      success: true,
      message: 'Task deleted successfully'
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