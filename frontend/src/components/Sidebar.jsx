import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import {
  Users,
  BookOpen,
  CheckSquare,
  Calendar,
  BarChart3,
  Settings,
  Home
} from 'lucide-react';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: Home,
      path: '/hod-dashboard',
      description: 'Overview and statistics'
    },
    {
      id: 'teachers',
      label: 'Teachers',
      icon: Users,
      path: '/hod-dashboard/teachers',
      description: 'Manage teachers'
    },
    {
      id: 'subjects',
      label: 'Subjects',
      icon: BookOpen,
      path: '/hod-dashboard/subjects',
      description: 'Manage subjects'
    },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: CheckSquare,
      path: '/hod-dashboard/tasks',
      description: 'Manage tasks'
    },
    {
      id: 'timetable',
      label: 'Timetable',
      icon: Calendar,
      path: '/hod-dashboard/timetable',
      description: 'Generate and view timetable'
    }
  ];

  const isActive = (path) => {
    if (path === '/hod-dashboard') {
      return location.pathname === '/hod-dashboard';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="w-64 bg-white shadow-sm border-r h-full overflow-y-auto">
      <div className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">HOD Panel</h2>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Button
                key={item.id}
                variant={active ? "default" : "ghost"}
                className={`w-full justify-start h-auto p-3 ${
                  active
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
                onClick={() => navigate(item.path)}
              >
                <Icon className="w-5 h-5 mr-3" />
                <div className="text-left">
                  <div className="font-medium">{item.label}</div>
                  <div className={`text-xs ${active ? 'text-blue-600' : 'text-gray-500'}`}>
                    {item.description}
                  </div>
                </div>
              </Button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default Sidebar;