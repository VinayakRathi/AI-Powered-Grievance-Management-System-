import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Sun, Moon, Globe, LogOut, ShieldAlert, Leaf, Bell, Check, Trash2, Eye } from 'lucide-react';

export default function Navbar({ onOpenAuth }) {
  const { 
    user, logout, theme, toggleTheme, language, toggleLanguage, isSandbox, t, fontSize, setFontSize, 
    viewOverride, setViewOverride, citizenTab, setCitizenTab,
    notifications, unreadCount, markNotificationAsRead, markAllNotificationsAsRead, deleteNotification, clearAllNotifications
  } = useApp();

  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-nature-cream-dark/50 dark:border-nature-moss-light/80 bg-nature-cream-light/80 dark:bg-nature-moss/80 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Left Side: Logo & Portal Title */}
        <div className="flex items-center space-x-3 cursor-pointer">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-gov-purple to-gov-blue flex items-center justify-center text-white font-extrabold shadow-md shadow-emerald-500/10">
            <Leaf className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-gov-purple to-gov-orange bg-clip-text text-transparent">
                {t('app_title')}
              </span>
              {isSandbox && (
                <span className="flex items-center space-x-0.5 px-2 py-0.5 text-[9px] font-bold rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300 border border-orange-200 dark:border-orange-900/50">
                  <ShieldAlert className="w-2.5 h-2.5" />
                  <span>SANDBOX</span>
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide uppercase">
              {t('app_subtitle')}
            </p>
          </div>
        </div>

        {/* Center: Navigation Links */}
        {user && user.role === 'citizen' ? (
          <nav className="hidden md:flex items-center space-x-6 text-xs font-bold text-slate-600 dark:text-slate-300">

            <button
              onClick={() => { setViewOverride(null); setCitizenTab('list'); }}
              className={`transition-colors hover:text-gov-purple py-1 border-b-2 ${viewOverride === null && citizenTab === 'list' ? 'text-gov-purple border-gov-purple font-extrabold' : 'border-transparent'}`}
            >
              My Complaints
            </button>
            <button
              onClick={() => { setViewOverride(null); setCitizenTab('notifications'); }}
              className={`transition-colors hover:text-gov-purple py-1 border-b-2 ${viewOverride === null && citizenTab === 'notifications' ? 'text-gov-purple border-gov-purple font-extrabold' : 'border-transparent'}`}
            >
              Notifications
            </button>
            <button
              onClick={() => { setViewOverride(null); setCitizenTab('profile'); }}
              className={`transition-colors hover:text-gov-purple py-1 border-b-2 ${viewOverride === null && citizenTab === 'profile' ? 'text-gov-purple border-gov-purple font-extrabold' : 'border-transparent'}`}
            >
              Profile
            </button>
          </nav>
        ) : !user ? (
          <nav className="hidden md:flex items-center space-x-6 text-xs font-bold text-slate-600 dark:text-slate-300">
            <button
              onClick={() => {
                setViewOverride('public');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="transition-colors hover:text-gov-purple py-1 border-b-2 border-transparent"
            >
              Home
            </button>
            <button
              onClick={() => {
                setViewOverride('public');
                setTimeout(() => {
                  document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
              className="transition-colors hover:text-gov-purple py-1 border-b-2 border-transparent"
            >
              About
            </button>
            <button
              onClick={() => {
                setViewOverride('public');
                setTimeout(() => {
                  document.getElementById('stats-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
              className="transition-colors hover:text-gov-purple py-1 border-b-2 border-transparent"
            >
              Track Complaint
            </button>
            <button
              onClick={() => {
                // Focus/Open chatbot
                document.getElementById('chatbot-toggle-btn')?.click();
              }}
              className="transition-colors hover:text-gov-purple py-1 border-b-2 border-transparent"
            >
              Help Center
            </button>
          </nav>
        ) : null}

        {/* Right Side: Toolbar and Auth Profiles */}
        <div className="flex items-center space-x-4">
          
          {/* Text Size Scale (Accessibility) */}
          <div className="flex items-center border border-slate-200/50 dark:border-slate-800/60 rounded-lg overflow-hidden bg-slate-100/50 dark:bg-slate-950/50 p-0.5" id="accessibility-toolbar">
            <button
              type="button"
              onClick={() => setFontSize('sm')}
              className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${fontSize === 'sm' ? 'bg-gov-purple text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'}`}
              title="A- (Smaller text)"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontSize('md')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors ${fontSize === 'md' ? 'bg-gov-purple text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'}`}
              title="A (Default text)"
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontSize('lg')}
              className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${fontSize === 'lg' ? 'bg-gov-purple text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'}`}
              title="A+ (Larger text for seniors)"
            >
              A+
            </button>
          </div>

          {/* Language Toggle */}
          <button
            onClick={() => toggleLanguage(language === 'en' ? 'hi' : 'en')}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/55 dark:border-slate-700/50 transition duration-150"
            title="Toggle Language"
            id="lang-toggle-btn"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>

          {/* Notification Bell Dropdown */}
          {user && (
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen(!bellOpen)}
                className="relative p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/55 dark:border-slate-700/50 transition duration-150 text-slate-600 dark:text-slate-350"
                title="Notifications"
                id="navbar-bell-btn"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-650 text-[9px] font-extrabold text-white animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl z-50 overflow-hidden text-xs text-slate-750 dark:text-slate-200 transition-all font-semibold">
                  <div className="flex items-center justify-between p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <span className="font-extrabold text-gov-purple">Notifications ({unreadCount})</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsAsRead}
                        className="text-[10px] text-gov-blue hover:underline font-bold"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-slate-405 dark:text-slate-500 italic">
                        No notifications found.
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <div
                          key={n._id}
                          className={`p-3 transition-colors ${
                            !n.readStatus 
                              ? 'bg-slate-50/70 dark:bg-slate-950/20 border-l-2 border-gov-purple' 
                              : 'hover:bg-slate-50/40 dark:hover:bg-slate-955/10'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <span className="font-extrabold text-slate-800 dark:text-slate-100 pr-2">
                              {n.title}
                            </span>
                            <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                              n.priority === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' :
                              n.priority === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300' :
                              n.priority === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/30 dark:text-yellow-300' :
                              'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                            }`}>
                              {n.priority}
                            </span>
                          </div>
                          <p className="text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                            {n.message}
                          </p>
                          <div className="flex justify-between items-center mt-2 text-[10px] text-slate-400">
                            <span>{new Date(n.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            <div className="flex space-x-2">
                              {!n.readStatus && (
                                <button
                                  onClick={() => markNotificationAsRead(n._id)}
                                  className="text-gov-purple hover:text-gov-purple-dark"
                                  title="Mark as read"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => deleteNotification(n._id)}
                                className="text-slate-400 hover:text-red-500"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2 border-t border-slate-100 dark:border-slate-800 text-center bg-slate-50 dark:bg-slate-955">
                    <button
                      onClick={() => {
                        setBellOpen(false);
                        if (user.role === 'citizen') {
                          setViewOverride(null);
                          setCitizenTab('notifications');
                        } else {
                          setViewOverride('notifications');
                        }
                      }}
                      className="w-full text-center text-gov-purple hover:underline font-extrabold"
                    >
                      View All Notifications
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/55 dark:border-slate-700/50 transition duration-150 text-slate-600 dark:text-slate-300"
            title="Toggle Theme"
            id="theme-toggle-btn"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* User Section */}
          {user ? (
            <div className="flex items-center space-x-3 pl-3 border-l border-slate-200 dark:border-slate-800">
              <div className="hidden md:block text-right">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{user.name}</p>
                <p className="text-[9px] uppercase font-bold text-gov-orange">{user.role}</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center font-bold text-indigo-700 dark:text-indigo-300 text-xs border border-indigo-200 dark:border-indigo-900">
                {user.name[0].toUpperCase()}
              </div>
              <button
                onClick={logout}
                className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition duration-150"
                title="Log Out"
                id="logout-btn"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100/80 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 rounded-lg transition duration-150"
                id="login-trigger-btn"
              >
                Sign In
              </button>
              <button
                onClick={() => onOpenAuth('register', 'citizen')}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-gov-blue hover:bg-gov-blue-dark rounded-lg shadow-sm transition duration-150"
                id="register-trigger-btn"
              >
                Register
              </button>
            </div>
          )}

        </div>
      </div>
      
      {/* Mobile Citizen Navigation Bar */}
      {user && user.role === 'citizen' && (
        <div className="md:hidden flex justify-around bg-nature-cream/95 dark:bg-nature-moss/95 backdrop-blur-md border-t border-nature-cream-dark/50 dark:border-nature-moss-light/25 py-2.5 px-4 text-[10px] font-bold text-slate-500 dark:text-slate-400">

          <button
            onClick={() => { setViewOverride(null); setCitizenTab('list'); }}
            className={`transition-colors hover:text-gov-purple ${viewOverride === null && citizenTab === 'list' ? 'text-gov-purple font-extrabold' : ''}`}
          >
            My Complaints
          </button>
          <button
            onClick={() => { setViewOverride(null); setCitizenTab('notifications'); }}
            className={`transition-colors hover:text-gov-purple ${viewOverride === null && citizenTab === 'notifications' ? 'text-gov-purple font-extrabold' : ''}`}
          >
            Notifications
          </button>
          <button
            onClick={() => { setViewOverride(null); setCitizenTab('profile'); }}
            className={`transition-colors hover:text-gov-purple ${viewOverride === null && citizenTab === 'profile' ? 'text-gov-purple font-extrabold' : ''}`}
          >
            Profile
          </button>
        </div>
      )}
    </header>
  );
}
