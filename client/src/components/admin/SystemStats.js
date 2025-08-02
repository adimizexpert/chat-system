import React, { useState, useEffect } from 'react';
import { FiUsers, FiUserCheck, FiUserX, FiMessageSquare, FiLink, FiTrendingUp } from 'react-icons/fi';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../LoadingSpinner';

const SystemStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/admin/stats');
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
      toast.error('Failed to load system statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  const statCards = [
    {
      name: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: FiUsers,
      color: 'bg-blue-500',
      change: '+12%',
      changeType: 'positive'
    },
    {
      name: 'Online Users',
      value: stats?.onlineUsers || 0,
      icon: FiUserCheck,
      color: 'bg-green-500',
      change: '+5%',
      changeType: 'positive'
    },
    {
      name: 'Blocked Users',
      value: stats?.blockedUsers || 0,
      icon: FiUserX,
      color: 'bg-red-500',
      change: '-2%',
      changeType: 'negative'
    },
    {
      name: 'Active Assignments',
      value: stats?.totalAssignments || 0,
      icon: FiLink,
      color: 'bg-purple-500',
      change: '+8%',
      changeType: 'positive'
    },
    {
      name: 'Total Messages',
      value: stats?.totalMessages || 0,
      icon: FiMessageSquare,
      color: 'bg-indigo-500',
      change: '+15%',
      changeType: 'positive'
    },
    {
      name: 'Workers',
      value: stats?.totalWorkers || 0,
      icon: FiTrendingUp,
      color: 'bg-yellow-500',
      change: '+3%',
      changeType: 'positive'
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">System Overview</h2>
        <p className="text-gray-600">Real-time statistics and system health</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="card hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4 flex-1">
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      stat.changeType === 'positive'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {stat.change}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">New user registered</span>
              </div>
              <span className="text-xs text-gray-500">2 min ago</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-600">New assignment created</span>
              </div>
              <span className="text-xs text-gray-500">5 min ago</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Message sent</span>
              </div>
              <span className="text-xs text-gray-500">10 min ago</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button className="w-full btn-primary flex items-center justify-center space-x-2">
              <FiUsers className="h-4 w-4" />
              <span>Create New User</span>
            </button>
            <button className="w-full btn-secondary flex items-center justify-center space-x-2">
              <FiLink className="h-4 w-4" />
              <span>Create Assignment</span>
            </button>
            <button className="w-full btn-secondary flex items-center justify-center space-x-2">
              <FiMessageSquare className="h-4 w-4" />
              <span>View All Messages</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemStats; 