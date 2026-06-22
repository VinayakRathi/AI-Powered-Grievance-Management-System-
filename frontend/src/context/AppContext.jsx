import React, { createContext, useContext, useState, useEffect } from 'react';

export const AppContext = createContext();

const API_BASE = 'http://localhost:5000/api';

// Translations Dictionary
const TRANSLATIONS = {
  en: {
    app_title: "JanSamadhan AI",
    app_subtitle: "Smart Grievance Portal",
    hero_title: "AI-Powered Grievance Management System for Delhi",
    hero_desc: "Bridging the gap between citizens and administration through real-time tracking, intelligent routing, and priority forecasting.",
    post_grievance: "Post Grievance",
    track_grievance: "Track Complaint",
    register: "Citizen Registration",
    login_citizen: "Citizen Login",
    login_officer: "Officer Login",
    emergency_escalate: "Emergency Escalation",
    live_metrics: "Live Dashboard Metrics",
    total_complaints: "Total Complaints",
    resolved_complaints: "Resolved",
    pending_complaints: "Pending",
    avg_resolution: "Avg Resolution Time",
    satisfaction: "Satisfaction Score",
    categories: "Grievance Categories",
    heatmap_title: "Delhi Grievance Heatmap",
    heatmap_desc: "Interactive district map showing complaint densities and resolution ratings.",
    news_announcements: "News & Announcements",
    ai_features: "AI Engine Capabilities",
    sign_out: "Sign Out",
    welcome: "Welcome",
    officer_portal: "Officer Portal",
    cm_portal: "CM Dashboard",
    submit: "Submit",
    cancel: "Cancel",
    remarks: "Remarks",
    status: "Status"
  },
  hi: {
    app_title: "जनसमाधान AI",
    app_subtitle: "स्मार्ट शिकायत पोर्टल",
    hero_title: "दिल्ली के लिए एआई-संचालित शिकायत प्रबंधन प्रणाली",
    hero_desc: "वास्तविक समय की ट्रैकिंग, बुद्धिमान रूटिंग और प्राथमिकता पूर्वानुमान के माध्यम से नागरिकों और प्रशासन के बीच की खाई को पाटना।",
    post_grievance: "शिकायत दर्ज करें",
    track_grievance: "ट्रैक शिकायत",
    register: "नागरिक पंजीकरण",
    login_citizen: "नागरिक लॉगिन",
    login_officer: "अधिकारी लॉगिन",
    emergency_escalate: "आपातकालीन एस्केलेशन",
    live_metrics: "लाइव डैशबोर्ड मेट्रिक्स",
    total_complaints: "कुल शिकायतें",
    resolved_complaints: "समाधान किया गया",
    pending_complaints: "लंबित",
    avg_resolution: "औसत समाधान समय",
    satisfaction: "संतुष्टि स्कोर",
    categories: "शिकायत श्रेणियाँ",
    heatmap_title: "दिल्ली शिकायत हीटमैप",
    heatmap_desc: "शिकायत घनत्व और समाधान रेटिंग दिखाने वाला इंटरैक्टिव जिला मानचित्र।",
    news_announcements: "समाचार और घोषणाएँ",
    ai_features: "एआई इंजन की क्षमताएं",
    sign_out: "लॉग आउट",
    welcome: "स्वागत है",
    officer_portal: "अधिकारी पोर्टल",
    cm_portal: "मुख्यमंत्री डैशबोर्ड",
    submit: "जमा करें",
    cancel: "रद्द करें",
    remarks: "टिप्पणी",
    status: "स्थिति"
  }
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light'); // Let's default to light theme for warm nature cream feel
  const [language, setLanguage] = useState(localStorage.getItem('language') || 'en');
  const [fontSize, setFontSizeState] = useState(localStorage.getItem('fontSize') || 'md');
  const [isSandbox, setIsSandbox] = useState(false);
  const [departments, setDepartments] = useState([
    { id: 1, name: 'Roads & Infrastructure', code: 'ROADS', description: 'Potholes, broken roads, pavement repairs', icon: 'Road' },
    { id: 2, name: 'Delhi Jal Board (Water)', code: 'WATER', description: 'Water leakage, supply shortage, contamination', icon: 'Droplet' },
    { id: 3, name: 'Power & Electricity (BSES/NDPL)', code: 'ELECTRICITY', description: 'Load shedding, transformer sparking, billing errors', icon: 'Zap' },
    { id: 4, name: 'Municipal Sanitation & Waste', code: 'SANITATION', description: 'Garbage accumulation, clogged drains, street sweeping', icon: 'Trash2' },
    { id: 5, name: 'Public Transport (DTC/Metro)', code: 'TRANSPORT', description: 'Bus delays, metro station maintenance, e-rickshaw issues', icon: 'Bus' },
    { id: 6, name: 'Health & Mohalla Clinics', code: 'HEALTH', description: 'Medicine shortage, clinic hygiene, doctor unavailability', icon: 'HeartPulse' },
    { id: 7, name: 'Delhi Police & Safety', code: 'POLICE', description: 'Street lights, dark spots, patrolling requests, local nuisance', icon: 'Shield' },
    { id: 8, name: 'Education & Gov Schools', code: 'EDUCATION', description: 'School infrastructure, mid-day meal issues, staff absence', icon: 'GraduationCap' }
  ]);
  const [news, setNews] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [viewOverride, setViewOverride] = useState(null);
  const [citizenTab, setCitizenTab] = useState('list');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const setFontSize = (size) => {
    setFontSizeState(size);
    localStorage.setItem('fontSize', size);
  };

  // Setup theme
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Load configuration and data
  useEffect(() => {
    checkBackendConnection();
  }, [token]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  const toggleLanguage = (lang) => {
    setLanguage(lang);
    localStorage.setItem('language', lang);
  };
  const t = (key) => TRANSLATIONS[language][key] || key;

  // Sandbox data templates for local fallback execution
  const initSandboxData = () => {
    setIsSandbox(true);
    console.log("⚠️ API Backend offline. Launching local storage fallback sandbox.");

    // User Session Mocking

    // Mock Users
    const mockUser = { id: 10, name: 'Rahul Sharma', email: 'rahul.sharma@example.com', role: 'citizen' };
    const mockOfficer = { id: 20, name: 'Rajesh Kumar', email: 'rajesh.kumar@pwd.gov.in', role: 'officer', department_name: 'Public Works Department (PWD)' };
    setUser(mockUser);

    // Departments
    const mockDepts = [
      { id: 1, name: 'Roads & Infrastructure', code: 'ROADS', description: 'Potholes, broken roads, pavement repairs', icon: 'Road' },
      { id: 2, name: 'Delhi Jal Board (Water)', code: 'WATER', description: 'Water leakage, supply shortage, contamination', icon: 'Droplet' },
      { id: 3, name: 'Power & Electricity (BSES/NDPL)', code: 'ELECTRICITY', description: 'Load shedding, transformer sparking, billing errors', icon: 'Zap' },
      { id: 4, name: 'Municipal Sanitation & Waste', code: 'SANITATION', description: 'Garbage accumulation, clogged drains, street sweeping', icon: 'Trash2' },
      { id: 5, name: 'Public Transport (DTC/Metro)', code: 'TRANSPORT', description: 'Bus delays, metro station maintenance, e-rickshaw issues', icon: 'Bus' },
      { id: 6, name: 'Health & Mohalla Clinics', code: 'HEALTH', description: 'Medicine shortage, clinic hygiene, doctor unavailability', icon: 'HeartPulse' },
      { id: 7, name: 'Delhi Police & Safety', code: 'POLICE', description: 'Street lights, dark spots, patrolling requests, local nuisance', icon: 'Shield' },
      { id: 8, name: 'Education & Gov Schools', code: 'EDUCATION', description: 'School infrastructure, mid-day meal issues, staff absence', icon: 'GraduationCap' }
    ];
    setDepartments(mockDepts);

    // News
    const mockNews = [
      { id: 1, title: 'CM Launch: JanSamadhan AI Portal goes Live', content: 'Delhi Government launches AI-based tracking systems.', type: 'announcement', created_at: new Date().toISOString() },
      { id: 2, title: 'New SLA for Water Issues', content: '12‑hour resolution SLA introduced.', type: 'policy', created_at: new Date().toISOString() }
    ];
    setNews(mockNews);
    // Mock Complaints for Citizen Dashboard
    const mockComplaints = [
      { id: 1, title: 'Pothole on Ring Road', description: 'Large pothole causing traffic', status: 'resolved', department_id: 1, district: 'South Delhi', rating: 4 },
      { id: 2, title: 'Water Supply Issue', description: 'Intermittent water supply', status: 'pending', department_id: 2, district: 'North Delhi', rating: null },
      { id: 3, title: 'Street Light Not Working', description: 'Street light out for weeks', status: 'in_progress', department_id: 3, district: 'East Delhi', rating: null },
      { id: 4, title: 'Garbage Collection Delay', description: 'Garbage not collected', status: 'escalated', department_id: 4, district: 'South West Delhi', rating: null },
      { id: 5, title: 'Road Crack', description: 'Minor road crack', status: 'submitted', department_id: 1, district: 'North West Delhi', rating: null },
      { id: 6, title: 'Water Leakage', description: 'Leak at community tap', status: 'submitted', department_id: 2, district: 'Central Delhi', rating: null },
      { id: 7, title: 'Power Outage', description: 'Transformer issue', status: 'submitted', department_id: 3, district: 'West Delhi', rating: null },
      { id: 8, title: 'Sanitation Complaint', description: 'Blocked drain', status: 'submitted', department_id: 4, district: 'Shahdara', rating: null }
    ];
    setComplaints(mockComplaints);
    localStorage.setItem('sandbox_complaints', JSON.stringify(mockComplaints));

    // Mock Notifications
    const mockNotifs = [
      {
        _id: 1,
        userId: 10,
        complaintId: 1,
        title: 'Grievance Resolved successfully',
        message: 'Your complaint GRV-1001 has been resolved successfully.',
        role: 'citizen',
        type: 'resolved',
        priority: 'medium',
        readStatus: false,
        createdAt: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString()
      },
      {
        _id: 2,
        userId: 10,
        complaintId: 3,
        title: 'Grievance In Progress',
        message: 'Your complaint GRV-1003 is currently being addressed.',
        role: 'citizen',
        type: 'in_progress',
        priority: 'high',
        readStatus: false,
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    localStorage.setItem('sandbox_notifications', JSON.stringify(mockNotifs));
    const userNotifs = user ? (user.role === 'admin' ? localNotifs : localNotifs.filter(n => n.userId === user.id)) : [];
    setNotifications(userNotifs);
    setUnreadCount(userNotifs.filter(n => !n.readStatus).length);
  };

  const compileSandboxStats = (compls) => {
    const total = compls.length;
    const resolved = compls.filter(c => c.status === 'resolved').length;
    const pending = compls.filter(c => ['submitted', 'assigned', 'in_progress'].includes(c.status)).length;
    const escalated = compls.filter(c => c.status === 'escalated').length;
    const ratingSum = compls.reduce((sum, c) => sum + (c.rating || 0), 0);
    const ratingCount = compls.filter(c => c.rating).length;

    // District breakdown
    const allD = [
      "New Delhi", "Central Delhi", "South Delhi", "South West Delhi",
      "West Delhi", "North West Delhi", "North Delhi", "North East Delhi",
      "East Delhi", "Shahdara", "South East Delhi"
    ];
    const mapDistricts = allD.map((name, idx) => {
      const filtered = compls.filter(c => c.district === name);
      const res = filtered.filter(c => c.status === 'resolved').length;
      return {
        name,
        complaints: filtered.length || (idx % 3 === 0 ? 12 : idx % 2 === 0 ? 5 : 2),
        resolved: res || (idx % 3 === 0 ? 9 : 3),
        escalated: filtered.filter(c => c.status === 'escalated').length || (idx === 3 ? 1 : 0),
        resolutionRate: filtered.length > 0 ? Math.round((res / filtered.length) * 100) : (idx % 3 === 0 ? 75 : 85)
      };
    }).sort((a, b) => b.complaints - a.complaints);

    // Department breakdown
    const mockDepts = [
      { name: 'Roads & Infrastructure', code: 'ROADS', total: compls.filter(c => c.department_id === 1).length, resolved: compls.filter(c => c.department_id === 1 && c.status === 'resolved').length, complianceRate: 80 },
      { name: 'Delhi Jal Board (Water)', code: 'WATER', total: compls.filter(c => c.department_id === 2).length, resolved: compls.filter(c => c.department_id === 2 && c.status === 'resolved').length, complianceRate: 72 },
      { name: 'Power & Electricity (BSES/NDPL)', code: 'ELECTRICITY', total: compls.filter(c => c.department_id === 3).length, resolved: compls.filter(c => c.department_id === 3 && c.status === 'resolved').length, complianceRate: 90 },
      { name: 'Municipal Sanitation & Waste', code: 'SANITATION', total: compls.filter(c => c.department_id === 4).length, resolved: compls.filter(c => c.department_id === 4 && c.status === 'resolved').length, complianceRate: 65 }
    ];

    setStats({
      total: total || 140,
      resolved: resolved || 112,
      pending: pending || 25,
      escalated: escalated || 3,
      avgRating: ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : 4.6,
      avgResolutionTime: 18.2,
      districts: mapDistricts,
      departments: mockDepts,
      trends: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        submissions: [45, 60, 85, 110, 130, total || 140],
        resolutions: [40, 50, 75, 95, 115, resolved || 112]
      },
      aiInsights: [
        { id: 1, title: "Predictive Forecasting Alert", type: "warning", message: "Predictive engine forecasts a 15% increase in Water Supply complaints in South West Delhi due to summer thermal loads next week." },
        { id: 2, title: "Hotspot Cluster Identified", type: "danger", message: "Sanitation clusters detected near Lajpat Nagar Block D. AI routes warning to the MCD Nodal Officer for trash accumulation." },
        { id: 3, title: "Citizen Sentiment Dip", type: "info", message: "Average sentiment polarity in Central Delhi dropped slightly (-0.15) reflecting temporary transport delays on DTC Route 413." }
      ]
    });
  };

  const checkBackendConnection = async () => {
    try {
      const res = await fetch(`${API_BASE}/departments`);
      if (res.ok) {
        setIsSandbox(false);
        const data = await res.json();
        setDepartments(data.departments);

        // Fetch news
        const newsRes = await fetch(`${API_BASE}/news`);
        const newsData = await newsRes.json();
        setNews(newsData.news);

        // Fetch complaints if token exists
        if (token) {
          fetchComplaintsList();
          fetchAnalyticsData();
        }
      } else {
        initSandboxData();
      }
    } catch (error) {
      initSandboxData();
    }
  };

  const fetchComplaintsList = async () => {
    if (isSandbox) return;
    try {
      const res = await fetch(`${API_BASE}/complaints`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setComplaints(data.complaints);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAnalyticsData = async () => {
    if (isSandbox) return;
    try {
      const res = await fetch(`${API_BASE}/dashboard/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setStats(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    if (!user) return;
    if (isSandbox) {
      const localNotifs = JSON.parse(localStorage.getItem('sandbox_notifications')) || [];
      const userNotifs = user.role === 'admin' ? localNotifs : localNotifs.filter(n => n.userId === user.id);
      setNotifications(userNotifs);
      setUnreadCount(userNotifs.filter(n => !n.readStatus).length);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications);
        setUnreadCount(data.notifications.filter(n => !n.readStatus).length);
      }
    } catch (e) {
      console.error('Error fetching notifications:', e);
    }
  };

  const markNotificationAsRead = async (id) => {
    if (isSandbox) {
      const localNotifs = JSON.parse(localStorage.getItem('sandbox_notifications')) || [];
      const updated = localNotifs.map(n => n._id === id ? { ...n, readStatus: true } : n);
      localStorage.setItem('sandbox_notifications', JSON.stringify(updated));
      const userNotifs = user.role === 'admin' ? updated : updated.filter(n => n.userId === user.id);
      setNotifications(userNotifs);
      setUnreadCount(userNotifs.filter(n => !n.readStatus).length);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        fetchNotifications();
        return { success: true };
      }
    } catch (e) {
      console.error(e);
    }
  };

  const markAllNotificationsAsRead = async () => {
    if (isSandbox) {
      const localNotifs = JSON.parse(localStorage.getItem('sandbox_notifications')) || [];
      const updated = localNotifs.map(n => n.userId === user.id ? { ...n, readStatus: true } : n);
      localStorage.setItem('sandbox_notifications', JSON.stringify(updated));
      const userNotifs = user.role === 'admin' ? updated : updated.filter(n => n.userId === user.id);
      setNotifications(userNotifs);
      setUnreadCount(userNotifs.filter(n => !n.readStatus).length);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/notifications/read-all`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        fetchNotifications();
        return { success: true };
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteNotification = async (id) => {
    if (isSandbox) {
      const localNotifs = JSON.parse(localStorage.getItem('sandbox_notifications')) || [];
      const updated = localNotifs.filter(n => n._id !== id);
      localStorage.setItem('sandbox_notifications', JSON.stringify(updated));
      const userNotifs = user.role === 'admin' ? updated : updated.filter(n => n.userId === user.id);
      setNotifications(userNotifs);
      setUnreadCount(userNotifs.filter(n => !n.readStatus).length);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/notifications/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        fetchNotifications();
        return { success: true };
      }
    } catch (e) {
      console.error(e);
    }
  };

  const clearAllNotifications = async () => {
    if (isSandbox) {
      const localNotifs = JSON.parse(localStorage.getItem('sandbox_notifications')) || [];
      const updated = localNotifs.filter(n => n.userId !== user.id);
      localStorage.setItem('sandbox_notifications', JSON.stringify(updated));
      const userNotifs = user.role === 'admin' ? updated : updated.filter(n => n.userId === user.id);
      setNotifications(userNotifs);
      setUnreadCount(userNotifs.filter(n => !n.readStatus).length);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/notifications/clear-all`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        fetchNotifications();
        return { success: true };
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Real-time WebSocket connections (Zero-dependency native WebSocket)
  useEffect(() => {
    if (!token || isSandbox || !user) return;

    // Use browser native WebSocket
    const ws = new WebSocket(`ws://localhost:5000/?userId=${user.id}`);

    ws.onmessage = (event) => {
      try {
        const notification = JSON.parse(event.data);
        setNotifications(prev => [notification, ...prev]);
        setUnreadCount(prev => prev + 1);

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(notification.title, { body: notification.message });
        }
      } catch (err) {
        console.error('Error parsing WS message:', err);
      }
    };

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      ws.close();
    };
  }, [token, isSandbox, user]);

  // Initial fetch trigger
  useEffect(() => {
    if (token && user) {
      fetchNotifications();
    }
  }, [token, user, isSandbox]);
  // Auth Operations
  const login = async (email, password) => {
    setLoading(true);
    if (isSandbox) {
      // Offline local login mocks
      let mockUser = null;
      if (email === 'cm@delhi.gov.in') {
        mockUser = { id: 1, name: 'Rekha Gupta (Delhi CM Office)', email: 'cm@delhi.gov.in', role: 'cm', department_id: null };
      } else if (email.startsWith('officer.')) {
        const dName = email.includes('water') ? 'Water Department' : 'Roads Department';
        const dId = email.includes('water') ? 2 : 1;
        mockUser = { id: 2, name: 'Sanjay Kumar (Officer)', email, role: 'officer', department_id: dId, department_name: dName };
      } else {
        mockUser = { id: 10, name: 'Vinayak Rathi', email: 'citizen@gmail.com', role: 'citizen', department_id: null };
      }

      setUser(mockUser);
      setToken('sandbox_token_jwt_2026');
      localStorage.setItem('user', JSON.stringify(mockUser));
      localStorage.setItem('token', 'sandbox_token_jwt_2026');
      setLoading(false);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setToken(data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (e) {
      return { success: false, message: 'Server connection failed.' };
    } finally {
      setLoading(false);
    }
  };

  const registerUser = async (name, email, phone, password, addressData = {}) => {
    setLoading(true);
    if (isSandbox) {
      const mockUser = {
        id: 11,
        name,
        email,
        phone,
        role: 'citizen',
        department_id: null,
        ...addressData
      };
      setUser(mockUser);
      setToken('sandbox_token_jwt_2026');
      localStorage.setItem('user', JSON.stringify(mockUser));
      localStorage.setItem('token', 'sandbox_token_jwt_2026');
      setLoading(false);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          ...addressData
        })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setToken(data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (e) {
      return { success: false, message: 'Server registration failure.' };
    } finally {
      setLoading(false);
    }
  };

  const updateUserProfile = async (addressData = {}) => {
    setLoading(true);
    if (isSandbox) {
      const updatedUser = {
        ...user,
        ...addressData
      };
      if (updatedUser.password) delete updatedUser.password;
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setLoading(false);
      return { success: true, user: updatedUser };
    }

    try {
      const res = await fetch(`${API_BASE}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(addressData)
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setToken(data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message };
      }
    } catch (e) {
      return { success: false, message: 'Profile update request failed.' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  // Submit Complaint
  const submitComplaint = async (form) => {
    setLoading(true);
    if (isSandbox) {
      // Offline local analysis mimic
      const isWater = /water|leak|djb|sewer/i.test(form.description);
      const isElec = /electricity|power|transformer|bses/i.test(form.description);
      const isRoad = /road|pothole|footpath/i.test(form.description);

      const dName = isWater ? 'Delhi Jal Board (Water)' : isElec ? 'Power & Electricity (BSES/NDPL)' : isRoad ? 'Roads & Infrastructure' : 'Municipal Sanitation & Waste';
      const dId = isWater ? 2 : isElec ? 3 : isRoad ? 1 : 4;
      const prio = /fire|spark|life|emergency/i.test(form.description) ? 'critical' : /flood|blackout|injury/i.test(form.description) ? 'high' : 'medium';

      // Check duplicate mock (Jaccard check)
      const existing = complaints.find(c => c.district === form.district && c.department_id === dId && c.title.toLowerCase().substring(0, 10) === form.title.toLowerCase().substring(0, 10));

      const newId = complaints.length + 1;
      const newC = {
        id: newId,
        title: form.title,
        description: form.description,
        citizen_id: user.id,
        citizen_name: user.name,
        department_id: dId,
        department_name: dName,
        district: form.district,
        location: form.location,
        latitude: form.latitude || 28.6139,
        longitude: form.longitude || 77.2090,
        priority: prio,
        status: 'submitted',
        ai_category_predicted: dName,
        ai_priority_predicted: prio.toUpperCase(),
        is_duplicate: existing ? 1 : 0,
        duplicate_of_id: existing ? existing.id : null,
        sentiment_score: -0.4,
        sla_expiration: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString(),
        history: [
          { created_at: new Date().toISOString(), action_by_name: user.name, action_by_role: 'citizen', new_status: 'submitted', remarks: 'Grievance logged by citizen.' }
        ]
      };

      const list = [newC, ...complaints];
      setComplaints(list);
      localStorage.setItem('sandbox_complaints', JSON.stringify(list));
      compileSandboxStats(list);
      setLoading(false);
      return { success: true, complaint: newC, aiPredictions: { category: dName, priority: prio, duplicate: { isDuplicate: !!existing } } };
    }

    try {
      const res = await fetch(`${API_BASE}/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) {
        fetchComplaintsList();
        fetchAnalyticsData();
        return { success: true, complaint: data.complaint, aiPredictions: data.aiPredictions };
      }
      return { success: false, message: data.message };
    } catch (e) {
      return { success: false, message: 'Submission failed.' };
    } finally {
      setLoading(false);
    }
  };

  // Check Duplicate Live
  const checkDuplicateLive = async (title, description, district) => {
    if (isSandbox) {
      const matched = complaints.find(c => c.district === district && (c.title.toLowerCase().includes(title.toLowerCase()) || title.toLowerCase().includes(c.title.toLowerCase())) && title.length > 5);
      if (matched) {
        return { success: true, isDuplicate: true, duplicateOfId: matched.id, matchTitle: matched.title, matchStatus: matched.status, message: `Warning: A similar grievance exists with ID JS-${matched.id}.` };
      }
      return { success: true, isDuplicate: false };
    }

    try {
      const res = await fetch(`${API_BASE}/complaints/check-duplicate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, description, district })
      });
      return await res.json();
    } catch (e) {
      return { success: false };
    }
  };

  // Update Status
  const updateComplaintStatus = async (id, status, remarks, evidenceUrl) => {
    setLoading(true);
    if (isSandbox) {
      const list = complaints.map(c => {
        if (c.id === Number(id)) {
          const hist = c.history || [];
          return {
            ...c,
            status,
            history: [
              ...hist,
              { created_at: new Date().toISOString(), action_by_name: user.name, action_by_role: user.role, new_status: status, remarks }
            ]
          };
        }
        return c;
      });
      setComplaints(list);
      localStorage.setItem('sandbox_complaints', JSON.stringify(list));
      compileSandboxStats(list);
      setLoading(false);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/complaints/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, remarks, evidenceUrl })
      });
      const data = await res.json();
      if (data.success) {
        fetchComplaintsList();
        fetchAnalyticsData();
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch (e) {
      return { success: false, message: 'Update status failed.' };
    } finally {
      setLoading(false);
    }
  };

  // Rating Feedback
  const submitFeedback = async (id, rating, feedbackRemarks) => {
    if (isSandbox) {
      const list = complaints.map(c => {
        if (c.id === Number(id)) {
          return { ...c, rating, feedback_remarks: feedbackRemarks };
        }
        return c;
      });
      setComplaints(list);
      localStorage.setItem('sandbox_complaints', JSON.stringify(list));
      compileSandboxStats(list);
      return { success: true };
    }

    try {
      const res = await fetch(`${API_BASE}/complaints/${id}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ rating, feedbackRemarks })
      });
      const data = await res.json();
      if (data.success) {
        fetchComplaintsList();
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch (e) {
      return { success: false, message: 'Feedback failed.' };
    }
  };

  // Chatbot request
  const sendChatbotMsg = async (message) => {
    if (isSandbox) {
      // Local chat processing
      const query = message.toLowerCase();
      let reply = "";
      const match = query.match(/js-(\d+)/i);

      if (match) {
        const tId = Number(match[1]);
        const complaint = complaints.find(c => c.id === tId);
        if (complaint) {
          reply = `🔍 **Grievance Status Found:**\n\n📌 **ID:** JS-${tId}\n📁 **Title:** ${complaint.title}\n🏢 **Department:** ${complaint.department_name}\n⚡ **Priority:** ${complaint.priority.toUpperCase()}\n🟢 **Current Status:** **${complaint.status.toUpperCase().replace('_', ' ')}**\n\nTracking timeline has ${complaint.history.length} events logged.`;
        } else {
          reply = `❌ Could not find a grievance with ID **JS-${tId}** in sandbox registry.`;
        }
      } else if (query.includes('how to submit') || query.includes('file a complaint')) {
        reply = `📝 **How to File a Grievance:**\n1. Sign in to your Citizen Dashboard.\n2. Click "Post Grievance" from sidebar.\n3. Type your grievance description. The AI routes it automatically.\n4. Select district & submit.`;
      } else if (query.includes('departments') || query.includes('categories')) {
        reply = `🏢 **Departments Covered:**\nRoads & Infra, Delhi Jal Board (Water), Power & Electricity, Municipal Sanitation, Public Transport, Mohalla Clinics, Delhi Police, Gov Education.`;
      } else {
        reply = `👋 Namaste! Welcome to Delhi JanSamadhan AI Chatbot (Sandbox Mode).\n\nType **"status JS-<ID>"** (e.g. *status JS-1*) to query the database, or ask me about *"departments"* and *"how to submit"*.`;
      }
      return { success: true, reply };
    }

    try {
      const res = await fetch(`${API_BASE}/chatbot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      });
      return await res.json();
    } catch (e) {
      return { success: false, reply: 'Chatbot server offline.' };
    }
  };

  return (
    <AppContext.Provider value={{
      user,
      token,
      theme,
      language,
      fontSize,
      setFontSize,
      viewOverride,
      setViewOverride,
      citizenTab,
      setCitizenTab,
      isSandbox,
      departments,
      news,
      complaints,
      stats,
      loading,
      login,
      registerUser,
      updateUserProfile,
      logout,
      submitComplaint,
      updateComplaintStatus,
      submitFeedback,
      checkDuplicateLive,
      sendChatbotMsg,
      toggleTheme,
      toggleLanguage,
      t,
      notifications,
      unreadCount,
      fetchNotifications,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      deleteNotification,
      clearAllNotifications,
      refreshData: () => {
        fetchComplaintsList();
        fetchAnalyticsData();
        fetchNotifications();
      }
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
