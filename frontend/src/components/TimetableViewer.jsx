import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { timetableAPI } from '../services/api';
import { Calendar, Clock, Users, MapPin, RefreshCw } from 'lucide-react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import Layout from './Layout';

const TimetableViewer = () => {
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTimetable();
  }, []);

  const fetchTimetable = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await timetableAPI.getLatest();
      setTimetable(response.data.timetable);
    } catch (error) {
      console.error('Error fetching timetable:', error);
      setError('Failed to load timetable. Please generate one first.');
      setTimetable(null);
    } finally {
      setLoading(false);
    }
  };

  const prepareCalendarEvents = () => {
    if (!timetable?.slots) return [];

    return timetable.slots.map(slot => ({
      id: slot.id,
      title: `${slot.subject?.name || 'Unknown Subject'}`,
      start: `${timetable.weekStart.split('T')[0]}T${slot.time.split('-')[0]}`,
      end: `${timetable.weekStart.split('T')[0]}T${slot.time.split('-')[1]}`,
      backgroundColor: getSubjectColor(slot.subject?.name || ''),
      borderColor: getSubjectColor(slot.subject?.name || ''),
      textColor: '#ffffff',
      extendedProps: {
        teacher: slot.teacher?.name || 'Unassigned',
        room: slot.room || 'TBA',
        subject: slot.subject?.name || 'Unknown Subject',
        time: slot.time,
        day: slot.day
      }
    }));
  };

  const getSubjectColor = (subjectName) => {
    const colors = [
      '#3b82f6', // blue
      '#10b981', // emerald
      '#f59e0b', // amber
      '#ef4444', // red
      '#8b5cf6', // violet
      '#06b6d4', // cyan
      '#84cc16', // lime
      '#f97316', // orange
      '#ec4899', // pink
      '#6366f1'  // indigo
    ];

    // Simple hash function to get consistent colors for subjects
    let hash = 0;
    for (let i = 0; i < subjectName.length; i++) {
      hash = subjectName.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const handleEventClick = (info) => {
    const { teacher, room, subject, time, day } = info.event.extendedProps;
    alert(
      `Subject: ${subject}\n` +
      `Teacher: ${teacher}\n` +
      `Room: ${room}\n` +
      `Time: ${time}\n` +
      `Day: ${day}`
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2">Loading timetable...</span>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Timetable Viewer</h1>
            <p className="text-gray-600 mt-1">View and manage the generated timetable</p>
          </div>
          <Button onClick={fetchTimetable} variant="outline" className="flex items-center space-x-2">
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </Button>
        </div>

        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2 text-red-800">
                <Calendar className="w-5 h-5" />
                <span className="font-medium">Error</span>
              </div>
              <p className="text-red-700 mt-2">{error}</p>
              <Button
                onClick={() => window.location.href = '/hod-dashboard/timetable'}
                className="mt-3"
                size="sm"
              >
                Generate Timetable
              </Button>
            </CardContent>
          </Card>
        )}

        {timetable && (
          <>
            {/* Timetable Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Week Starting</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {new Date(timetable.weekStart).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Slots</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{timetable.slots?.length || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Scheduled lectures
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Subjects</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {new Set(timetable.slots?.map(slot => slot.subject?.name).filter(Boolean)).size}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Unique subjects
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Calendar View */}
            <Card>
              <CardHeader>
                <CardTitle>Weekly Schedule</CardTitle>
                <CardDescription>
                  Interactive timetable view - click on any lecture for details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FullCalendar
                  plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                  initialView="timeGridWeek"
                  events={prepareCalendarEvents()}
                  headerToolbar={{
                    left: 'prev,next today',
                    center: 'title',
                    right: 'dayGridMonth,timeGridWeek,timeGridDay'
                  }}
                  height={700}
                  eventClick={handleEventClick}
                  eventDisplay="block"
                  dayMaxEvents={3}
                  moreLinkClick="popover"
                  slotMinTime="08:00:00"
                  slotMaxTime="18:00:00"
                  businessHours={{
                    daysOfWeek: [1, 2, 3, 4, 5], // Monday - Friday
                    startTime: '09:00',
                    endTime: '17:00',
                  }}
                  slotDuration="01:00:00"
                  snapDuration="00:15:00"
                  eventTimeFormat={{
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  }}
                />
              </CardContent>
            </Card>

            {/* Legend */}
            <Card>
              <CardHeader>
                <CardTitle>Subject Color Legend</CardTitle>
                <CardDescription>Each subject has a unique color for easy identification</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {timetable.slots && [...new Set(timetable.slots.map(slot => slot.subject?.name).filter(Boolean))].map(subjectName => (
                    <div key={subjectName} className="flex items-center space-x-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: getSubjectColor(subjectName) }}
                      />
                      <span className="text-sm font-medium">{subjectName}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {!timetable && !error && (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Timetable Generated</h3>
              <p className="text-gray-600 mb-4">
                Generate a timetable to view the schedule here
              </p>
              <Button onClick={() => window.location.href = '/hod-dashboard/timetable'}>
                Generate Timetable
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default TimetableViewer;