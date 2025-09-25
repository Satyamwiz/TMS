/**
 * Timetable Generator with Constraint Satisfaction
 * Uses backtracking algorithm with pruning for optimal timetable generation
 */

/**
 * Timetable Generator with Constraint Satisfaction
 * Uses backtracking algorithm with pruning for optimal timetable generation
 */
class TimetableGenerator {

  constructor(constraints) {
    this.workingDays = constraints.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    this.startTime = constraints.startTime || '09:00';
    this.endTime = constraints.endTime || '17:00';
    this.lectureDuration = constraints.lectureDuration || 60; // minutes
    this.lunchBreak = constraints.lunchBreak || { start: '12:00', duration: 60 };
    this.maxLecturesPerDay = constraints.maxLecturesPerDay || 4;

    this.timeSlots = this.generateTimeSlots();
    this.solution = null;
  }

  /**
   * Generate all possible time slots for the week
   */
  generateTimeSlots() {
    const slots = [];
    const days = this.workingDays;

    days.forEach(day => {
      const daySlots = [];
      let currentTime = this.parseTime(this.startTime);

      while (currentTime < this.parseTime(this.endTime)) {
        // Skip lunch break
        const lunchStart = this.parseTime(this.lunchBreak.start);
        const lunchEnd = lunchStart + this.lunchBreak.duration * 60000;

        if (currentTime >= lunchStart && currentTime < lunchEnd) {
          currentTime = lunchEnd;
          continue;
        }

        const slotEnd = currentTime + this.lectureDuration * 60000;

        // Don't go beyond end time
        if (slotEnd > this.parseTime(this.endTime)) {
          break;
        }

        daySlots.push({
          day,
          startTime: this.formatTime(currentTime),
          endTime: this.formatTime(slotEnd)
        });

        currentTime = slotEnd;
      }

      slots.push(...daySlots);
    });

    return slots;
  }

  /**
   * Parse time string to milliseconds
   */
  parseTime(timeString) {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 3600000 + minutes * 60000;
  }

  /**
   * Format milliseconds to time string
   */
  formatTime(milliseconds) {
    const hours = Math.floor(milliseconds / 3600000);
    const minutes = Math.floor((milliseconds % 3600000) / 60000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  /**
   * Check if a teacher is available at a given time slot
   */
  isTeacherAvailable(teacherSchedule, day, timeSlot) {
    return !teacherSchedule.some(slot =>
      slot.day === day &&
      slot.startTime === timeSlot.startTime
    );
  }

  /**
   * Check if a room is available at a given time slot
   */
  isRoomAvailable(roomSchedule, day, timeSlot) {
    return !roomSchedule.some(slot =>
      slot.day === day &&
      slot.startTime === timeSlot.startTime
    );
  }

  /**
   * Check if daily lecture limit is exceeded
   */
  isWithinDailyLimit(teacherSchedule, day, maxLectures) {
    const dayLectures = teacherSchedule.filter(slot => slot.day === day).length;
    return dayLectures < maxLectures;
  }

  /**
   * Calculate subject distribution score
   */
  calculateDistributionScore(subjects, assignments) {
    const dayCounts = {};

    assignments.forEach(assignment => {
      if (!dayCounts[assignment.day]) {
        dayCounts[assignment.day] = {};
      }
      if (!dayCounts[assignment.day][assignment.subjectId]) {
        dayCounts[assignment.day][assignment.subjectId] = 0;
      }
      dayCounts[assignment.day][assignment.subjectId]++;
    });

    let score = 0;
    subjects.forEach(subject => {
      const subjectDays = Object.keys(dayCounts).filter(day =>
        dayCounts[day][subject.id]
      );

      // Prefer even distribution across days
      const expectedDays = Math.ceil(subject.weeklyLectures / this.maxLecturesPerDay);
      score += Math.abs(subjectDays.length - expectedDays) * 10;
    });

    return score;
  }

  /**
   * Generate timetable using backtracking algorithm
   */
  async generateTimetable(subjects, teachers) {
    // Prepare data structures
    const subjectMap = {};
    subjects.forEach(subject => {
      subjectMap[subject.id] = subject;
    });

    const teacherMap = {};
    teachers.forEach(teacher => {
      teacherMap[teacher.id] = teacher;
    });

    // Initialize schedules
    const teacherSchedules = {};
    const roomSchedules = {};
    const assignments = [];

    teachers.forEach(teacher => {
      teacherSchedules[teacher.id] = [];
    });

    // Available rooms (can be extended)
    const rooms = ['101', '102', '103', '104', '105', '201', '202', '203', '204', '205'];

    // Sort subjects by weekly lectures (descending) for better distribution
    const sortedSubjects = subjects.sort((a, b) => b.weeklyLectures - a.weeklyLectures);

    // Generate all required slots for each subject
    const requiredSlots = [];
    sortedSubjects.forEach(subject => {
      for (let i = 0; i < subject.weeklyLectures; i++) {
        requiredSlots.push({
          subjectId: subject.id,
          teacherId: subject.teacherId,
          subjectName: subject.name,
          teacherName: teacherMap[subject.teacherId].name
        });
      }
    });

    // Shuffle slots for randomization
    this.shuffleArray(requiredSlots);

    // Try to assign slots
    const success = this.backtrack(
      requiredSlots,
      0,
      assignments,
      teacherSchedules,
      roomSchedules,
      rooms,
      subjectMap,
      teacherMap
    );

    if (success) {
      return {
        success: true,
        assignments: assignments.sort((a, b) => {
          const dayOrder = this.workingDays.indexOf(a.day) - this.workingDays.indexOf(b.day);
          if (dayOrder !== 0) return dayOrder;
          return a.startTime.localeCompare(b.startTime);
        }),
        constraints: {
          workingDays: this.workingDays,
          startTime: this.startTime,
          endTime: this.endTime,
          lectureDuration: this.lectureDuration,
          lunchBreak: this.lunchBreak,
          maxLecturesPerDay: this.maxLecturesPerDay
        }
      };
    } else {
      return {
        success: false,
        message: 'Unable to generate timetable with given constraints. Try adjusting the constraints or reducing the number of lectures.'
      };
    }
  }

  /**
   * Backtracking algorithm to assign time slots
   */
  backtrack(requiredSlots, index, assignments, teacherSchedules, roomSchedules, rooms, subjectMap, teacherMap) {
    if (index === requiredSlots.length) {
      return true; // All slots assigned successfully
    }

    const slot = requiredSlots[index];
    const availableSlots = this.getAvailableSlots(
      slot.teacherId,
      teacherSchedules,
      roomSchedules,
      rooms
    );

    // Sort available slots by preference (earlier days, better times)
    availableSlots.sort((a, b) => {
      const dayA = this.workingDays.indexOf(a.day);
      const dayB = this.workingDays.indexOf(b.day);
      if (dayA !== dayB) return dayA - dayB;

      // Prefer slots before lunch
      const lunchTime = this.parseTime(this.lunchBreak.start);
      const timeA = this.parseTime(a.startTime);
      const timeB = this.parseTime(b.startTime);

      if ((timeA < lunchTime) !== (timeB < lunchTime)) {
        return timeA < lunchTime ? -1 : 1;
      }

      return timeA - timeB;
    });

    for (const timeSlot of availableSlots) {
      // Find available room
      const availableRoom = rooms.find(room =>
        this.isRoomAvailable(roomSchedules[room] || [], timeSlot.day, timeSlot)
      );

      if (!availableRoom) continue;

      // Assign the slot
      const assignment = {
        ...slot,
        day: timeSlot.day,
        startTime: timeSlot.startTime,
        endTime: timeSlot.endTime,
        room: availableRoom
      };

      assignments.push(assignment);

      // Update schedules
      if (!teacherSchedules[slot.teacherId]) {
        teacherSchedules[slot.teacherId] = [];
      }
      teacherSchedules[slot.teacherId].push(timeSlot);

      if (!roomSchedules[availableRoom]) {
        roomSchedules[availableRoom] = [];
      }
      roomSchedules[availableRoom].push(timeSlot);

      // Recurse
      if (this.backtrack(requiredSlots, index + 1, assignments, teacherSchedules, roomSchedules, rooms, subjectMap, teacherMap)) {
        return true;
      }

      // Backtrack
      assignments.pop();
      teacherSchedules[slot.teacherId].pop();
      roomSchedules[availableRoom].pop();
    }

    return false; // No valid assignment found
  }

  /**
   * Get available time slots for a teacher
   */
  getAvailableSlots(teacherId, teacherSchedules, roomSchedules, rooms) {
    const teacherSchedule = teacherSchedules[teacherId] || [];
    const availableSlots = [];

    this.timeSlots.forEach(slot => {
      // Check teacher availability
      if (!this.isTeacherAvailable(teacherSchedule, slot.day, slot)) {
        return;
      }

      // Check daily limit
      if (!this.isWithinDailyLimit(teacherSchedule, slot.day, this.maxLecturesPerDay)) {
        return;
      }

      // Check if any room is available
      const hasAvailableRoom = rooms.some(room =>
        this.isRoomAvailable(roomSchedules[room] || [], slot.day, slot)
      );

      if (hasAvailableRoom) {
        availableSlots.push(slot);
      }
    });

    return availableSlots;
  }

  /**
   * Shuffle array using Fisher-Yates algorithm
   */
  shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }
}

export default TimetableGenerator;