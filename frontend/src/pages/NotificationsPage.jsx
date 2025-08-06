import React, { useEffect, useState } from 'react';
import { notificationAPI } from '../services/api';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all'); // Filter: all, info, warning, error

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { type: filter } : {};
      const res = await notificationAPI.getAll(params);
      setNotifications(res.data);
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      setNotifications(notifications.filter(n => n.id !== id));
    } catch {
      // handle error
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">My Notifications</h1>
      <div className="mb-4">
        <label className="mr-2 font-medium">Filter:</label>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="border rounded p-1">
          <option value="all">All</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
        </select>
      </div>

      {loading ? (
        <p>Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <p>No notifications.</p>
      ) : (
        <ul className="space-y-3">
          {notifications.map(({ id, message, type, createdAt }) => (
            <li key={id} className={`p-3 rounded shadow border-l-4 ${
              type === 'error' ? 'border-red-600 bg-red-50' :
              type === 'warning' ? 'border-yellow-500 bg-yellow-50' :
              'border-blue-500 bg-blue-50'
            } flex justify-between items-center`}>
              <div>
                <p>{message}</p>
                <small className="text-gray-500">{new Date(createdAt).toLocaleString()}</small>
              </div>
              <button onClick={() => markRead(id)} className="text-blue-600 hover:underline text-sm ml-4" aria-label="Mark as read">Mark Read</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
