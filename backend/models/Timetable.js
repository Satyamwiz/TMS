import mongoose from 'mongoose';

const timetableSlotSchema = new mongoose.Schema({
  day: {
    type: String,
    required: [true, 'Day is required'],
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  },
  time: {
    type: String,
    required: [true, 'Time slot is required']
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: [true, 'Subject is required']
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Teacher is required']
  },
  room: {
    type: String,
    required: [true, 'Room is required'],
    trim: true
  }
});

const timetableSchema = new mongoose.Schema({
  weekStart: {
    type: Date,
    required: [true, 'Week start date is required']
  },
  slots: [timetableSlotSchema],
  constraints: {
    workingDays: {
      type: [String],
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
    },
    startTime: {
      type: String,
      default: '09:00'
    },
    endTime: {
      type: String,
      default: '17:00'
    },
    lectureDuration: {
      type: Number,
      default: 60 // minutes
    },
    lunchBreak: {
      start: {
        type: String,
        default: '12:00'
      },
      duration: {
        type: Number,
        default: 60 // minutes
      }
    },
    maxLecturesPerDay: {
      type: Number,
      default: 4
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Timetable creator is required']
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
timetableSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model('Timetable', timetableSchema);