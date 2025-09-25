import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { subjectsAPI, teachersAPI } from '../services/api';
import { ArrowLeft, BookOpen, Hash, Users, Save, X } from 'lucide-react';
import Layout from './Layout';

const AddSubject = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [teachers, setTeachers] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    weeklyLectures: '',
    teacherId: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      const response = await teachersAPI.getAll();
      setTeachers(response.data.teachers || []);
    } catch (error) {
      console.error('Error fetching teachers:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Subject name is required';
    }
    
    if (!formData.weeklyLectures) {
      newErrors.weeklyLectures = 'Weekly lectures is required';
    } else if (isNaN(formData.weeklyLectures) || parseInt(formData.weeklyLectures) < 1) {
      newErrors.weeklyLectures = 'Weekly lectures must be a positive number';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    try {
      const subjectData = {
        ...formData,
        weeklyLectures: parseInt(formData.weeklyLectures)
      };
      
      await subjectsAPI.create(subjectData);
      alert('Subject added successfully!');
      navigate('/hod-dashboard/subjects');
    } catch (error) {
      console.error('Error adding subject:', error);
      if (error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert('Error adding subject. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/hod-dashboard/subjects');
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-8">
        <div className="max-w-2xl mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={handleCancel}
              className="mb-4 hover:bg-white/50"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Subjects
            </Button>
            <div className="text-center">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Add New Subject</h1>
              <p className="text-gray-600">Enter the subject information below</p>
            </div>
          </div>

          {/* Form Card */}
          <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
            <CardHeader className="pb-6">
              <CardTitle className="flex items-center text-xl">
                <BookOpen className="w-5 h-5 mr-2 text-green-600" />
                Subject Information
              </CardTitle>
              <CardDescription>
                Fill in all the required information to add a new subject
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Subject Name Field */}
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                    Subject Name *
                  </Label>
                  <div className="relative">
                    <BookOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter subject name"
                      className={`pl-10 ${errors.name ? 'border-red-300 focus:border-red-500' : ''}`}
                    />
                  </div>
                  {errors.name && (
                    <p className="text-sm text-red-600 flex items-center">
                      <X className="w-3 h-3 mr-1" />
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Weekly Lectures Field */}
                <div className="space-y-2">
                  <Label htmlFor="weeklyLectures" className="text-sm font-medium text-gray-700">
                    Weekly Lectures *
                  </Label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="weeklyLectures"
                      name="weeklyLectures"
                      type="number"
                      min="1"
                      max="20"
                      value={formData.weeklyLectures}
                      onChange={handleInputChange}
                      placeholder="Number of lectures per week"
                      className={`pl-10 ${errors.weeklyLectures ? 'border-red-300 focus:border-red-500' : ''}`}
                    />
                  </div>
                  {errors.weeklyLectures && (
                    <p className="text-sm text-red-600 flex items-center">
                      <X className="w-3 h-3 mr-1" />
                      {errors.weeklyLectures}
                    </p>
                  )}
                </div>

                {/* Teacher Selection Field */}
                <div className="space-y-2">
                  <Label htmlFor="teacherId" className="text-sm font-medium text-gray-700">
                    Assigned Teacher
                  </Label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <select
                      id="teacherId"
                      name="teacherId"
                      value={formData.teacherId}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="">Select a teacher (optional)</option>
                      {teachers.map(teacher => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.name} - {teacher.email}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-xs text-gray-500">
                    Leave empty if you want to assign the teacher later
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4 pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    className="flex-1 hover:bg-gray-50"
                    disabled={loading}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Adding...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Add Subject
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default AddSubject;