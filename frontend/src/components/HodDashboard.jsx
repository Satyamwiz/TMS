import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { teachersAPI, tasksAPI, subjectsAPI, timetableAPI } from '../services/api';
import { Users, BookOpen, Calendar, CheckSquare, Plus, ArrowRight, RefreshCw } from 'lucide-react';
import Layout from './Layout';

const HodDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    teachers: 0,
    subjects: 0,
    tasks: 0,
    timetable: null
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    // Set up periodic refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const [teachersRes, subjectsRes, tasksRes, timetableRes] = await Promise.all([
        teachersAPI.getAll(),
        subjectsAPI.getAll(),
        tasksAPI.getAll(),
        timetableAPI.getLatest().catch(() => ({ data: { timetable: null } })) // Handle case where no timetable exists
      ]);

      setStats({
        teachers: teachersRes.data?.count || 0,
        subjects: subjectsRes.data?.count || 0,
        tasks: tasksRes.data?.count || 0,
        timetable: timetableRes.data?.timetable ? 'Generated' : 'Not Generated'
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Set default values on error
      setStats({
        teachers: 0,
        subjects: 0,
        tasks: 0,
        timetable: 'Not Generated'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTimetable = async () => {
    try {
      const constraints = {
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        startTime: '09:00',
        endTime: '17:00',
        lectureDuration: 60,
        maxLecturesPerDay: 4
      };

      await timetableAPI.generate(constraints);
      fetchStats(); // Refresh stats
      alert('Timetable generated successfully!');
    } catch (error) {
      console.error('Error generating timetable:', error);
      alert('Error generating timetable. Please try again.');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2">Loading dashboard...</span>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
            <p className="text-gray-600 mt-1">Welcome back! Here's what's happening in your system.</p>
          </div>
          <div className="flex space-x-2">
            <Button onClick={fetchStats} variant="outline" className="flex items-center space-x-2">
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </Button>
            <Button onClick={handleGenerateTimetable} className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <span>Generate Timetable</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Teachers</CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{stats.teachers}</div>
              <p className="text-xs text-gray-600">
                Active teachers in system
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
              <BookOpen className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.subjects}</div>
              <p className="text-xs text-gray-600">
                Subjects configured
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
              <CheckSquare className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.tasks}</div>
              <p className="text-xs text-gray-600">
                Tasks assigned
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Timetable Status</CardTitle>
              <Calendar className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{stats.timetable}</div>
              <p className="text-xs text-gray-600">
                Latest timetable status
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Plus className="w-5 h-5 mr-2" />
                Quick Actions
              </CardTitle>
              <CardDescription>Manage your teachers and subjects</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-start hover:bg-blue-50 hover:border-blue-200"
                onClick={() => navigate('/hod-dashboard/teachers')}
              >
                <Users className="w-4 h-4 mr-2" />
                Manage Teachers
                <ArrowRight className="w-4 h-4 ml-auto" />
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start hover:bg-green-50 hover:border-green-200"
                onClick={() => navigate('/hod-dashboard/subjects')}
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Manage Subjects
                <ArrowRight className="w-4 h-4 ml-auto" />
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start hover:bg-orange-50 hover:border-orange-200"
                onClick={() => navigate('/hod-dashboard/tasks')}
              >
                <CheckSquare className="w-4 h-4 mr-2" />
                Manage Tasks
                <ArrowRight className="w-4 h-4 ml-auto" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest system activities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
                  <span className="font-medium">Timetable generated</span>
                  <span className="text-gray-500">2 hours ago</span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
                  <span className="font-medium">New teacher added</span>
                  <span className="text-gray-500">1 day ago</span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
                  <span className="font-medium">Task completed</span>
                  <span className="text-gray-500">2 days ago</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default HodDashboard;