import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { tasksAPI, timetableAPI } from '../services/api';
import { CheckSquare, Calendar, Clock, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Header from './Header';
import CalendarView from './CalendarView';

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tasksRes, timetableRes] = await Promise.all([
        tasksAPI.getAll(),
        timetableAPI.getTeacherTimetable(JSON.parse(localStorage.getItem('user')).id)
      ]);

      setTasks(tasksRes.data.tasks);
      setTimetable(timetableRes.data.timetable);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskStatusUpdate = async (taskId, newStatus) => {
    try {
      await tasksAPI.update(taskId, { status: newStatus });
      fetchData(); // Refresh data
      setSelectedTask(null);
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const getTaskStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const prepareCalendarEvents = () => {
    const events = [];

    // Add timetable events
    if (timetable?.slots) {
      timetable.slots.forEach(slot => {
        events.push({
          title: `${slot.subject?.name || 'Unknown Subject'} - ${slot.teacher?.name || 'Unknown Teacher'}`,
          start: `${timetable.weekStart.split('T')[0]}T${slot.time.split('-')[0]}`,
          end: `${timetable.weekStart.split('T')[0]}T${slot.time.split('-')[1]}`,
          backgroundColor: '#3b82f6',
          borderColor: '#3b82f6',
          extendedProps: {
            room: slot.room,
            subject: slot.subject?.name || 'Unknown Subject',
            teacher: slot.teacher?.name || 'Unknown Teacher'
          }
        });
      });
    }

    // Add task events
    tasks.forEach(task => {
      events.push({
        title: `📋 ${task.title}`,
        start: task.deadline,
        allDay: true,
        backgroundColor: task.status === 'completed' ? '#10b981' : task.status === 'in-progress' ? '#f59e0b' : '#ef4444',
        borderColor: task.status === 'completed' ? '#10b981' : task.status === 'in-progress' ? '#f59e0b' : '#ef4444',
        extendedProps: {
          taskId: task._id,
          description: task.description,
          status: task.status
        }
      });
    });

    return events;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Teacher Dashboard</h1>
            <p className="text-gray-600 mt-1">Welcome! Here's your schedule and tasks overview.</p>
          </div>
          <div className="flex space-x-2">
            <Button onClick={fetchData} variant="outline" className="flex items-center space-x-2">
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </Button>
            <Button onClick={() => navigate('/teacher-dashboard/calendar')} className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <span>View Calendar</span>
            </Button>
          </div>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CheckSquare className="w-5 h-5 mr-2" />
                My Tasks
              </CardTitle>
              <CardDescription>Your assigned tasks and deadlines</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {tasks.length === 0 ? (
                  <p className="text-muted-foreground">No tasks assigned</p>
                ) : (
                  tasks.slice(0, 5).map(task => (
                    <div key={task._id} className="border rounded-lg p-3">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium">{task.title}</h4>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTaskStatusColor(task.status)}`}>
                          {task.status}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{task.description}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-muted-foreground">
                          Due: {new Date(task.deadline).toLocaleDateString()}
                        </span>
                        <div className="space-x-1">
                          {task.status === 'pending' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTaskStatusUpdate(task._id, 'in-progress')}
                            >
                              Start
                            </Button>
                          )}
                          {task.status === 'in-progress' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTaskStatusUpdate(task._id, 'completed')}
                            >
                              Complete
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Task Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Pending</span>
                  <span className="font-medium">{tasks.filter(t => t.status === 'pending').length}</span>
                </div>
                <div className="flex justify-between">
                  <span>In Progress</span>
                  <span className="font-medium">{tasks.filter(t => t.status === 'in-progress').length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Completed</span>
                  <span className="font-medium">{tasks.filter(t => t.status === 'completed').length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2" id="calendar-section">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                My Calendar
              </CardTitle>
              <CardDescription>Your weekly schedule and assigned tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <CalendarView
                events={prepareCalendarEvents()}
                onEventClick={(event) => {
                  if (event.extendedProps.taskId) {
                    // This is a task event
                    const task = tasks.find(t => t._id === event.extendedProps.taskId);
                    if (task) {
                      alert(`Task: ${task.title}\nDescription: ${task.description}\nStatus: ${task.status}\nDue: ${new Date(task.deadline).toLocaleDateString()}`);
                    }
                  } else {
                    // This is a timetable event
                    alert(`Subject: ${event.extendedProps.subject}\nRoom: ${event.extendedProps.room}`);
                  }
                }}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
    </div>
  );
};

export default TeacherDashboard;