import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Login from './components/Login';
import Register from './components/Register';
import HodDashboard from './components/HodDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import TeachersManagement from './components/TeachersManagement';
import SubjectsManagement from './components/SubjectsManagement';
import TasksManagement from './components/TasksManagement';
import AddTeacher from './components/AddTeacher';
import AddSubject from './components/AddSubject';
import AddTask from './components/AddTask';
import TeacherCalendar from './components/TeacherCalendar';
import TimetableGenerator from './components/TimetableGenerator';
import TimetableViewer from './components/TimetableViewer';
import './App.css';

function App() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const token = localStorage.getItem('token');

  const isAuthenticated = user && token;

  return (
    <Router>
      <div className="App">
        <ToastContainer
          position="top-right"
          autoClose={4000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
        <Routes>
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to={user.role === 'hod' ? '/hod-dashboard' : '/teacher-dashboard'} /> : <Login />}
          />
          <Route
            path="/register"
            element={isAuthenticated ? <Navigate to={user.role === 'hod' ? '/hod-dashboard' : '/teacher-dashboard'} /> : <Register />}
          />

          {/* HOD Dashboard Routes */}
          <Route
            path="/hod-dashboard"
            element={isAuthenticated && user.role === 'hod' ? <HodDashboard /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/teachers"
            element={isAuthenticated && user.role === 'hod' ? <TeachersManagement /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/teachers/add"
            element={isAuthenticated && user.role === 'hod' ? <AddTeacher /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/subjects"
            element={isAuthenticated && user.role === 'hod' ? <SubjectsManagement /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/subjects/add"
            element={isAuthenticated && user.role === 'hod' ? <AddSubject /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/tasks"
            element={isAuthenticated && user.role === 'hod' ? <TasksManagement /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/tasks/add"
            element={isAuthenticated && user.role === 'hod' ? <AddTask /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/timetable"
            element={isAuthenticated && user.role === 'hod' ? <TimetableGenerator /> : <Navigate to="/login" />}
          />
          <Route
            path="/hod-dashboard/timetable/view"
            element={isAuthenticated && user.role === 'hod' ? <TimetableViewer /> : <Navigate to="/login" />}
          />

          {/* Teacher Dashboard Route */}
          <Route
            path="/teacher-dashboard"
            element={isAuthenticated && user.role === 'teacher' ? <TeacherDashboard /> : <Navigate to="/login" />}
          />
          <Route
            path="/teacher-dashboard/calendar"
            element={isAuthenticated && user.role === 'teacher' ? <TeacherCalendar /> : <Navigate to="/login" />}
          />

          <Route
            path="/"
            element={<Navigate to={isAuthenticated ? (user.role === 'hod' ? '/hod-dashboard' : '/teacher-dashboard') : '/login'} />}
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
