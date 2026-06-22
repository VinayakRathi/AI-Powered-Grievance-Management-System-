import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Bell, Check, Trash2, Calendar, AlertTriangle, ShieldAlert, 
  Filter, ArrowUpDown, Inbox, Info, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function NotificationCenter() {
  const { 
    user, notifications, unreadCount, markNotificationAsRead, 
    markAllNotificationsAsRead, deleteNotification, clearAllNotifications, fetchNotifications
  } = useApp();

  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unread' | 'read' | 'complaint' | 'sla' | 'escalation' | 'system'
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'priority'
  const [loading, setLoading] = useState(false);

  const handleRefresh = async () => {
    setLoading(true);
    await fetchNotifications();
    setTimeout(() => setLoading(false), 500);
  };

  // Filter and Sort Notifications
  const processedNotifications = useMemo(() => {
    let result = [...notifications];

    // Filter
    if (activeFilter === 'unread') {
      result = result.filter(n => !n.readStatus);
    } else if (activeFilter === 'read') {
      result = result.filter(n => n.readStatus);
    } else if (['complaint', 'sla', 'escalation', 'system'].includes(activeFilter)) {
      result = result.filter(n => n.type === activeFilter);
    }

    // Sort
    if (sortBy === 'newest') {
      result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'priority') {
      const priorityWeights = { critical: 4, high: 3, medium: 2, low: 1 };
      result.sort((a, b) => {
        const weightA = priorityWeights[a.priority] || 0;
        const weightB = priorityWeights[b.priority] || 0;
        if (weightB !== weightA) return weightB - weightA;
        return new Date(b.createdAt) - new Date(a.createdAt); // Secondary sort: newest
      });
    }

    return result;
  }, [notifications, activeFilter, sortBy]);

  const getPriorityBadgeStyles = (priority) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 dark:bg-red-950/40 text-red-750 dark:text-red-300 border-red-200 dark:border-red-900/40';
      case 'high':
        return 'bg-orange-100 dark:bg-orange-950/40 text-orange-750 dark:text-orange-300 border-orange-200 dark:border-orange-900/40';
      case 'medium':
        return 'bg-yellow-100 dark:bg-yellow-950/30 text-yellow-805 dark:text-yellow-300 border-yellow-250 dark:border-yellow-900/20';
      default:
        return 'bg-blue-100 dark:bg-blue-950/40 text-blue-750 dark:text-blue-300 border-blue-200 dark:border-blue-900/40';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'sla':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'escalation':
        return <ShieldAlert className="w-4 h-4 text-orange-500" />;
      default:
        return <Bell className="w-4 h-4 text-gov-purple" />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 flex flex-col">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-nature-cream-dark/50 dark:border-slate-800 gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-gov-purple animate-pulse" />
            <span>Notification Command Center</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
            Manage your real-time alerts, system audits, and action items. You have <strong className="text-gov-orange">{unreadCount} unread</strong> notifications.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition flex items-center justify-center"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {notifications.length > 0 && (
            <>
              <button
                onClick={markAllNotificationsAsRead}
                className="px-4 py-2 bg-gov-purple/10 hover:bg-gov-purple/20 text-gov-purple rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark All as Read</span>
              </button>
              <button
                onClick={clearAllNotifications}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Inbox</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-8 flex-1 items-start">
        {/* Filters Panel */}
        <div className="lg:col-span-1 space-y-6">
          {/* Quick Filters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-5 shadow-sm">
            <h3 className="text-xs font-bold text-slate-405 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter By Status</span>
            </h3>
            <div className="flex flex-col space-y-1.5">
              {[
                { id: 'all', label: 'All Alerts', count: notifications.length },
                { id: 'unread', label: 'Unread Alerts', count: unreadCount },
                { id: 'read', label: 'Read History', count: notifications.length - unreadCount }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setActiveFilter(f.id)}
                  className={`flex justify-between items-center px-3 py-2 rounded-xl text-xs font-bold transition ${
                    activeFilter === f.id 
                      ? 'bg-gov-purple text-white' 
                      : 'hover:bg-slate-100/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350'
                  }`}
                >
                  <span>{f.label}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] ${
                    activeFilter === f.id 
                      ? 'bg-white/20 text-white' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}>{f.count}</span>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 my-4"></div>

            <h3 className="text-xs font-bold text-slate-405 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter By Type</span>
            </h3>
            <div className="flex flex-col space-y-1.5">
              {[
                { id: 'complaint', label: 'Grievance Updates' },
                { id: 'sla', label: 'SLA Warnings' },
                { id: 'escalation', label: 'Escalations' },
                { id: 'system', label: 'System Audits' }
              ].map(f => {
                const count = notifications.filter(n => n.type === f.id).length;
                return (
                  <button
                    key={f.id}
                    onClick={() => setActiveFilter(f.id)}
                    className={`flex justify-between items-center px-3 py-2 rounded-xl text-xs font-bold transition ${
                      activeFilter === f.id 
                        ? 'bg-gov-purple text-white' 
                        : 'hover:bg-slate-100/70 dark:hover:bg-slate-800 text-slate-650 dark:text-slate-350'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] ${
                      activeFilter === f.id 
                        ? 'bg-white/20 text-white' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sorting Control */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-5 shadow-sm">
            <h3 className="text-xs font-bold text-slate-405 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort Settings</span>
            </h3>
            <div className="flex flex-col space-y-1.5 text-xs font-bold">
              {[
                { id: 'newest', label: 'Newest First' },
                { id: 'oldest', label: 'Oldest First' },
                { id: 'priority', label: 'Priority (High to Low)' }
              ].map(s => (
                <button
                  key={s.id}
                  onClick={() => setSortBy(s.id)}
                  className={`text-left px-3 py-2 rounded-xl transition ${
                    sortBy === s.id 
                      ? 'bg-slate-100 dark:bg-slate-800 text-gov-purple font-extrabold' 
                      : 'hover:bg-slate-50/50 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="lg:col-span-3 space-y-4">
          <AnimatePresence mode="popLayout">
            {processedNotifications.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-12 text-center shadow-sm"
              >
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                  <Inbox className="w-8 h-8" />
                </div>
                <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-200">Inbox Clean</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  No notifications fit the active filter. Relax or trigger updates by filing/managing complaints.
                </p>
              </motion.div>
            ) : (
              processedNotifications.map((n, index) => (
                <motion.div
                  key={n._id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: Math.min(index * 0.05, 0.4) } }}
                  exit={{ opacity: 0, x: -100 }}
                  className={`bg-white dark:bg-slate-900 border ${
                    !n.readStatus 
                      ? 'border-gov-purple bg-gradient-to-r from-gov-purple/[0.02] to-transparent' 
                      : 'border-slate-200 dark:border-slate-850'
                  } rounded-3xl p-5 shadow-sm flex items-start gap-4 transition-all duration-300 relative overflow-hidden group`}
                >
                  {/* Read status light border */}
                  {!n.readStatus && (
                    <div className="absolute top-0 bottom-0 left-0 w-1 bg-gov-purple"></div>
                  )}

                  {/* Icon Column */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-150/40 dark:border-slate-850 shrink-0">
                    {getTypeIcon(n.type)}
                  </div>

                  {/* Body Column */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                          {n.title}
                        </span>
                        {!n.readStatus && (
                          <span className="w-2 h-2 bg-gov-purple rounded-full shrink-0" title="New notification"></span>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {n.priority && (
                          <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${getPriorityBadgeStyles(n.priority)}`}>
                            {n.priority}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 shrink-0">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{new Date(n.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed font-medium">
                      {n.message}
                    </p>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-850/50 mt-4 pt-3.5 text-[10px]">
                      <span className="text-slate-400 font-bold uppercase tracking-wider">
                        Role Inbox: {n.role || 'System'} • Type: {n.type}
                      </span>
                      
                      <div className="flex space-x-2 opacity-80 group-hover:opacity-100 transition-opacity">
                        {!n.readStatus && (
                          <button
                            onClick={() => markNotificationAsRead(n._id)}
                            className="px-3 py-1.5 bg-gov-purple/10 hover:bg-gov-purple/20 text-gov-purple rounded-xl font-bold transition flex items-center gap-1"
                            title="Mark as read"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Mark Read</span>
                          </button>
                        )}
                        <button
                          onClick={() => deleteNotification(n._id)}
                          className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl font-bold transition"
                          title="Delete notification"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
