import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { timetableAPI } from '../services/api';
import { Calendar, Clock, Users, BookOpen, Settings, Loader2 } from 'lucide-react';
import Layout from './Layout';

const TimetableGenerator = () => {
  const [constraints, setConstraints] = useState({
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    startTime: '09:00',
    endTime: '17:00',
    lectureDuration: 60,
    lunchBreakStart: '12:00',
    lunchBreakDuration: 60,
    maxLecturesPerDay: 4
  });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (field, value) => {
    setConstraints(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleWorkingDaysChange = (day, checked) => {
    setConstraints(prev => ({
      ...prev,
      workingDays: checked
        ? [...prev.workingDays, day]
        : prev.workingDays.filter(d => d !== day)
    }));
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');

    try {
      const response = await timetableAPI.generate(constraints);
      if (response.data.success) {
        alert('Timetable generated successfully!');
        // Optionally redirect to timetable view
        // navigate('/hod-dashboard/timetable/view');
      } else {
        setError('Failed to generate timetable. Please check your constraints.');
      }
    } catch (error) {
      console.error('Error generating timetable:', error);
      setError(error.response?.data?.message || 'Error generating timetable. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Timetable Generator</h1>
          <p className="text-gray-600 mt-1">Configure constraints and generate an optimized timetable</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Time Constraints */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Time Constraints
              </CardTitle>
              <CardDescription>Configure daily schedule parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={constraints.startTime}
                    onChange={(e) => handleInputChange('startTime', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="endTime">End Time</Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={constraints.endTime}
                    onChange={(e) => handleInputChange('endTime', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="lectureDuration">Lecture Duration (minutes)</Label>
                <Input
                  id="lectureDuration"
                  type="number"
                  min="30"
                  max="120"
                  value={constraints.lectureDuration}
                  onChange={(e) => handleInputChange('lectureDuration', parseInt(e.target.value))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="lunchBreakStart">Lunch Break Start</Label>
                  <Input
                    id="lunchBreakStart"
                    type="time"
                    value={constraints.lunchBreakStart}
                    onChange={(e) => handleInputChange('lunchBreakStart', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="lunchBreakDuration">Lunch Duration (minutes)</Label>
                  <Input
                    id="lunchBreakDuration"
                    type="number"
                    min="30"
                    max="120"
                    value={constraints.lunchBreakDuration}
                    onChange={(e) => handleInputChange('lunchBreakDuration', parseInt(e.target.value))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Working Days */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Working Days
              </CardTitle>
              <CardDescription>Select which days of the week to include</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {daysOfWeek.map(day => (
                  <label key={day} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={constraints.workingDays.includes(day)}
                      onChange={(e) => handleWorkingDaysChange(day, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium">{day}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Lecture Constraints */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BookOpen className="w-5 h-5 mr-2" />
                Lecture Constraints
              </CardTitle>
              <CardDescription>Configure lecture scheduling limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="maxLecturesPerDay">Maximum Lectures per Day</Label>
                <Input
                  id="maxLecturesPerDay"
                  type="number"
                  min="1"
                  max="8"
                  value={constraints.maxLecturesPerDay}
                  onChange={(e) => handleInputChange('maxLecturesPerDay', parseInt(e.target.value))}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Maximum number of lectures a teacher can have per day
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Generation Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Generation Settings
              </CardTitle>
              <CardDescription>Advanced timetable generation options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Smart Scheduling Features</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Prevents teacher conflicts (no double-booking)</li>
                  <li>• Distributes subjects evenly across the week</li>
                  <li>• Respects lunch break timing</li>
                  <li>• Honors maximum lectures per day limit</li>
                  <li>• Optimizes for balanced workload</li>
                </ul>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 p-3 rounded-lg">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Generate Button */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-medium">Ready to Generate Timetable?</h3>
                <p className="text-gray-600">
                  The system will create an optimized schedule based on your constraints
                </p>
              </div>
              <Button
                onClick={handleGenerate}
                disabled={generating || constraints.workingDays.length === 0}
                className="flex items-center space-x-2 px-8 py-3"
                size="lg"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-5 h-5" />
                    <span>Generate Timetable</span>
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Preview Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Schedule Summary</CardTitle>
            <CardDescription>Overview of your timetable configuration</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="font-medium text-gray-900">Working Days</div>
                <div className="text-gray-600">{constraints.workingDays.length} days</div>
                <div className="text-xs text-gray-500 mt-1">
                  {constraints.workingDays.join(', ')}
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="font-medium text-gray-900">Daily Schedule</div>
                <div className="text-gray-600">
                  {constraints.startTime} - {constraints.endTime}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {constraints.lectureDuration} min lectures
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="font-medium text-gray-900">Constraints</div>
                <div className="text-gray-600">
                  Max {constraints.maxLecturesPerDay} lectures/day
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Lunch: {constraints.lunchBreakStart} ({constraints.lunchBreakDuration} min)
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default TimetableGenerator;