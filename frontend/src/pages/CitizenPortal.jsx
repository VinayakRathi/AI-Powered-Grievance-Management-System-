import React, { useState, useEffect, useRef, useMemo } from 'react';

import { useApp } from '../context/AppContext';
import NotificationCenter from './NotificationCenter';
import { 
  FileText, List, Bell, ShieldAlert, CheckCircle, 
  MapPin, AlertTriangle, Sparkles, UploadCloud, Stars,
  ChevronRight, ArrowRight, Eye, Calendar, UserCheck, Loader, X,
  Info, Camera, RefreshCw, CameraOff, Edit2, Save, Lock, Key, CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

const customMarkerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const delhiDistricts = [
  "Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi", 
  "North West Delhi", "Shahdara", "South Delhi", "South East Delhi", "South West Delhi", "West Delhi"
];

// OSM Nominatim Reverse Geocoding Utility
const fetchReverseGeocode = async (lat, lng) => {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
      headers: { 'Accept-Language': 'en', 'User-Agent': 'DelhiJanSamadhanAI/1.0' }
    });
    if (res.ok) {
      const data = await res.json();
      return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  } catch (e) {
    console.error("Reverse geocoding error: ", e);
  }
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
};

// Re-centers the Leaflet Map dynamically
function MapRecenter({ center }) {
  const map = useMapEvents({});
  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], 14, { animate: true });
    }
  }, [center, map]);
  return null;
}

export default function CitizenPortal() {
  const { 
    complaints, departments, submitComplaint, submitFeedback, 
    checkDuplicateLive, t, isSandbox, refreshData, citizenTab, setCitizenTab, user,
    fontSize, theme, updateUserProfile
  } = useApp();

  // Guard: ensure user is loaded before rendering portal
  if (!user) {
    return <div className="p-4">Loading user data...</div>;
  }

  const [selectedComplaint, setSelectedComplaint] = useState(null);

  // Profile Edit States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editHouseNo, setEditHouseNo] = useState('');
  const [editStreet, setEditStreet] = useState('');
  const [editLandmark, setEditLandmark] = useState('');
  const [editDistrict, setEditDistrict] = useState('New Delhi');
  const [editPincode, setEditPincode] = useState('');
  const [editLatitude, setEditLatitude] = useState(null);
  const [editLongitude, setEditLongitude] = useState(null);
  const [editPassword, setEditPassword] = useState('');
  const [editConfirmPassword, setEditConfirmPassword] = useState('');
  const [editProfilePhoto, setEditProfilePhoto] = useState('');
  
  const [editCameraActive, setEditCameraActive] = useState(false);
  const [editCameraError, setEditCameraError] = useState('');
  const editVideoRef = useRef(null);
  const editStreamRef = useRef(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  // AI prediction placeholders
  const [aiPredicting, setAiPredicting] = useState(false);
  const [predictedCat, setPredictedCat] = useState(null);
  const [predictedDept, setPredictedDept] = useState(null);
  const [predictedPrio, setPredictedPrio] = useState(null);
  const handleFormSubmit = (e) => {
    e?.preventDefault?.();
    // Trigger AI prediction simulation
    setAiPredicting(true);
    // Dummy AI predictions – replace with real API later
    setTimeout(() => {
      setPredictedDept('Roads & Infrastructure');
      setPredictedCat('Pothole');
      setPredictedPrio('MEDIUM');
      setAiPredicting(false);
    }, 1500);
    setShowReviewModal(true);
  };
  
  const [title, setTitle] = useState('');
const [description, setDescription] = useState('');
const [district, setDistrict] = useState('New Delhi');
const [location, setLocation] = useState('');
const [editProfileError, setEditProfileError] = useState('');


// New grievance form states
const [evidenceFile, setEvidenceFile] = useState(null);
const [evidencePreview, setEvidencePreview] = useState(null);
const [evidenceUrl, setEvidenceUrl] = useState('');
const [uploadError, setUploadError] = useState('');
const [duplicateWarning, setDuplicateWarning] = useState(null);
const [locLoading, setLocLoading] = useState(false);
const [reverseGeocoding, setReverseGeocoding] = useState(false);
const [mapCenter, setMapCenter] = useState({ lat: 28.6139, lng: 77.2090 });
const [gpsPosition, setGpsPosition] = useState({ lat: 28.6139, lng: 77.2090 });
const markerRef = useRef(null);

// Handle evidence file selection
const handleFileChange = (e) => {
  const file = e.target.files[0];
  if (file) {
    setEvidenceFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setEvidencePreview({ url: ev.target.result, type: file.type.startsWith('video') ? 'video' : 'image' });
    };
    reader.readAsDataURL(file);
  }
};

// Trigger geolocation to set location
const triggerGeolocation = () => {
  if (!navigator.geolocation) return;
  setLocLoading(true);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      const newCenter = { lat: latitude, lng: longitude };
      setMapCenter(newCenter);
      setGpsPosition(newCenter);
      setLocation(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
      setLocLoading(false);
    },
    (err) => {
      console.error('Geolocation error', err);
      setLocLoading(false);
    }
  );
};

// Leaflet marker drag handler
const eventHandlers = {
  dragend() {
    if (markerRef.current) {
      const latLng = markerRef.current.getLatLng();
      setGpsPosition({ lat: latLng.lat, lng: latLng.lng });
      setMapCenter({ lat: latLng.lat, lng: latLng.lng });
    }
  },
};
  const [editProfileSuccess, setEditProfileSuccess] = useState('');
  const [editProfileLoading, setEditProfileLoading] = useState(false);
  const [editLocLoading, setEditLocLoading] = useState(false);

  const [profileMapCenter, setProfileMapCenter] = useState({ lat: 28.6139, lng: 77.2090 });

  // Initialize edit fields
  const handleStartEditProfile = () => {
    setEditEmail(user?.email || '');
    setEditPhone(user?.phone || '');
    setEditHouseNo(user?.house_no || '');
    setEditStreet(user?.street || '');
    setEditLandmark(user?.landmark || '');
    setEditDistrict(user?.district || 'New Delhi');
    setEditPincode(user?.pincode || '');
    setEditLatitude(user?.latitude || null);
    setEditLongitude(user?.longitude || null);
    setEditProfilePhoto(user?.profile_photo || '');
    setEditPassword('');
    setEditConfirmPassword('');
    setEditProfileError('');
    setEditProfileSuccess('');
    
    if (user?.latitude && user?.longitude) {
      setProfileMapCenter({ lat: user.latitude, lng: user.longitude });
    } else {
      setProfileMapCenter({ lat: 28.6139, lng: 77.2090 });
    }
    
    setIsEditingProfile(true);
  };

  const startEditCamera = async () => {
    setEditCameraError('');
    try {
      setEditCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      editStreamRef.current = stream;
      if (editVideoRef.current) {
        editVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      setEditCameraError("Could not access camera. Please allow permissions or use simulated capture.");
      setEditCameraActive(false);
    }
  };

  const stopEditCamera = () => {
    if (editStreamRef.current) {
      editStreamRef.current.getTracks().forEach(track => track.stop());
      editStreamRef.current = null;
    }
    setEditCameraActive(false);
  };

  const captureEditPhoto = () => {
    if (editVideoRef.current) {
      const video = editVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 320;
      canvas.height = video.videoHeight || 240;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setEditProfilePhoto(dataUrl);
      stopEditCamera();
    }
  };

  const simulateEditPhotoCapture = () => {
    const mockPhoto = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%2310b981"/><circle cx="50" cy="35" r="20" fill="%23ffffff"/><path d="M20 80c0-15 15-20 30-20s30 5 30 20z" fill="%23ffffff"/></svg>`;
    setEditProfilePhoto(mockPhoto);
    stopEditCamera();
  };

  useEffect(() => {
    if (!isEditingProfile || citizenTab !== 'profile') {
      stopEditCamera();
    }
  }, [isEditingProfile, citizenTab]);

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <AnimatePresence mode="wait">
        
        {/* TAB 1: LIST VIEW */}
        {citizenTab === 'list' && !selectedComplaint && (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">My Lodged Complaints</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">Track and review grievances submitted from your citizen account.</p>
              </div>
              <button
                onClick={() => setCitizenTab('submit')}
                className="px-4 py-2 text-xs font-bold text-white bg-gov-purple rounded-xl shadow hover:bg-gov-purple-dark transition"
              >
                + Lodge New Grievance
              </button>
            </div>

            <div className="glass-panel border border-slate-200/50 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-slate-950/40 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <th className="px-5 py-4">Grievance Ref</th>
                      <th className="px-5 py-4">Title</th>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4 text-center">Priority</th>
                      <th className="px-5 py-4 text-center">Status</th>
                      <th className="px-5 py-4">Lodged Date</th>
                      <th className="px-5 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-semibold divide-y divide-slate-200/40 dark:divide-slate-800/40">
                    {complaints.length > 0 ? (
                      complaints.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/10">
                          <td className="px-5 py-4 font-bold text-gov-purple">JS-{c.id}</td>
                          <td className="px-5 py-4 max-w-[200px] truncate text-slate-800 dark:text-slate-200 font-bold">{c.title}</td>
                          <td className="px-5 py-4 text-slate-500 dark:text-slate-400">{c.department_name || 'Unassigned'}</td>
                          <td className="px-5 py-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold ${
                              c.priority === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' :
                              c.priority === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300' :
                              'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                            }`}>
                              {c.priority}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold ${
                              c.status === 'resolved' ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300' :
                              c.status === 'in_progress' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300' :
                              c.status === 'escalated' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' :
                              'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}>
                              {c.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-slate-500 dark:text-slate-400">{new Date(c.created_at).toLocaleDateString()}</td>
                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => setSelectedComplaint(c)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition"
                            >
                              <Eye className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="text-center py-12 text-slate-400 dark:text-slate-500 font-bold">No grievances logged. Click "Lodge New" to submit.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* COMPLAINT DETAILED PAGE / TIMELINE */}
        {citizenTab === 'list' && selectedComplaint && (
          <motion.div
            key="details"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center border-b pb-4 dark:border-slate-800">
              <div>
                <button onClick={() => setSelectedComplaint(null)} className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 flex items-center space-x-1 mb-1">
                  <span>&larr; Back to list</span>
                </button>
                <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center">
                  Grievance Details: #JS-{selectedComplaint.id}
                </h1>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs uppercase font-extrabold ${
                selectedComplaint.status === 'resolved' ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40'
              }`}>
                {selectedComplaint.status.replace('_', ' ')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Detailed Description Pane */}
              <div className="md:col-span-2 space-y-4">
                <div className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 space-y-4">
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Grievance Title</h4>
                    <p className="text-base font-bold text-slate-800 dark:text-slate-200">{selectedComplaint.title}</p>
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Full Description</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{selectedComplaint.description}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 border-t pt-4 dark:border-slate-800">
                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">District</h4>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{selectedComplaint.district}</p>
                    </div>
                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Exact Landmark/Location</h4>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{selectedComplaint.location}</p>
                    </div>
                  </div>

                  {selectedComplaint.evidence_url && (
                    <div className="border-t pt-4 dark:border-slate-800">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Evidence Attached</h4>
                      <div className="p-3 bg-slate-100 dark:bg-slate-950/40 rounded-xl border flex items-center space-x-3 w-fit">
                        <span className="text-xs font-bold text-indigo-600">{selectedComplaint.evidence_url}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* AI Predictions Analysis Metadata */}
                <div className="p-5 rounded-2xl border border-indigo-150/40 dark:border-indigo-950/30 bg-gradient-to-r from-indigo-50/30 via-transparent to-transparent dark:from-indigo-950/10 dark:via-transparent dark:to-transparent space-y-3">
                  <h4 className="font-extrabold text-xs text-gov-purple flex items-center">
                    <Sparkles className="w-4 h-4 mr-1.5 animate-pulse" />
                    JanSamadhan AI Analysis Reports
                  </h4>
                  <div className="grid grid-cols-3 gap-2.5 text-[11px] font-bold">
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border shadow-sm text-center">
                      <p className="text-[9px] text-slate-400 uppercase tracking-wider">Routed Category</p>
                      <p className="text-slate-800 dark:text-slate-200 mt-1 max-w-[100px] truncate mx-auto">{selectedComplaint.ai_category_predicted || 'Auto Water'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border shadow-sm text-center">
                      <p className="text-[9px] text-slate-400 uppercase tracking-wider">Priority prediction</p>
                      <p className="text-gov-orange mt-1 uppercase">{selectedComplaint.priority}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border shadow-sm text-center">
                      <p className="text-[9px] text-slate-400 uppercase tracking-wider">Sentiment Score</p>
                      <p className="text-red-500 mt-1">{selectedComplaint.sentiment_score || -0.45}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side: Tracking timeline workflow and Ratings */}
              <div className="space-y-6">
                <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 space-y-4">
                  <h3 className="font-extrabold text-xs uppercase text-slate-500 dark:text-slate-400 border-b pb-2">Timeline Progress</h3>
                  
                  <div className="space-y-5 relative pl-4 border-l-2 border-slate-200 dark:border-slate-800 ml-1.5 text-xs font-semibold">
                    {(selectedComplaint.history || [
                      { created_at: selectedComplaint.created_at, action_by_name: 'Vinayak Rathi', action_by_role: 'citizen', new_status: 'submitted', remarks: 'Grievance lodged.' }
                    ]).map((hist, index) => (
                      <div key={index} className="relative">
                        <span className={`absolute -left-[22px] top-1 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${
                          hist.new_status === 'resolved' ? 'bg-green-500' : 'bg-gov-purple'
                        }`}></span>
                        <div>
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-slate-800 dark:text-slate-200 capitalize">{hist.new_status.replace('_', ' ')}</p>
                            <span className="text-[9px] text-slate-400 font-normal">{new Date(hist.created_at).toLocaleDateString()}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">{hist.remarks}</p>
                          <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">By: {hist.action_by_name} ({hist.action_by_role})</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Feedback Submission Pane */}
                {selectedComplaint.status === 'resolved' && (
                  <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 space-y-4">
                    <h3 className="font-extrabold text-xs uppercase text-slate-500 dark:text-slate-400 flex items-center">
                      <Stars className="w-4 h-4 mr-1 text-gov-orange" />
                      Rate Resolution Quality
                    </h3>

                    {selectedComplaint.rating ? (
                      <div className="space-y-2 text-xs font-semibold">
                        <div className="flex space-x-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <span key={s} className={`text-base ${s <= selectedComplaint.rating ? 'text-amber-500' : 'text-slate-300'}`}>★</span>
                          ))}
                        </div>
                        <p className="text-[10px] text-slate-500 leading-normal">Remarks: {selectedComplaint.feedback_remarks || 'No remarks added.'}</p>
                      </div>
                    ) : (
                      <form className="space-y-3">
                        <div className="flex space-x-1.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              type="button"
                              key={s}
                              className={`text-2xl transition hover:scale-110`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                        <div>
                          <textarea
                            placeholder="Add comments regarding service quality..."
                            rows="2"
                            className="w-full p-2.5 text-xs rounded-xl bg-slate-55 dark:bg-slate-950 border focus:outline-none focus:border-gov-purple"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full py-2 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-lg text-xs font-bold transition flex items-center justify-center space-x-1"
                        >
                          <span>Submit Rating</span>
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>

            </div>
          </motion.div>
        )}

        {/* TAB 2: FILE NEW GRIEVANCE FORM */}
        {citizenTab === 'submit' && (
          <>
            <motion.div
              key="submit"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">File standard public utility complaints. AI will review content to auto-detect categorization.</p>
            </motion.div>

            <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Fields Grid */}
              <div className="md:col-span-2 space-y-4 glass-panel p-6 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40">
                
                {/* Title */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Complaint Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="E.g., Severe water leakage in main street pipe"
                    className="w-full px-4 py-3 text-xs bg-nature-cream-light dark:bg-nature-moss/60 rounded-xl border border-nature-cream-dark dark:border-nature-moss-light/35 focus:outline-none focus:ring-2 focus:ring-gov-purple/20 focus:border-gov-purple text-slate-800 dark:text-slate-200 transition"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Detailed Description</label>
                  <textarea
                    required
                    rows="4"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide details of the grievance (leakage location, duration, impact). Minimum 15 characters to activate AI categorizer."
                    className="w-full px-4 py-3 text-xs bg-nature-cream-light dark:bg-nature-moss/60 rounded-xl border border-nature-cream-dark dark:border-nature-moss-light/35 focus:outline-none focus:ring-2 focus:ring-gov-purple/20 focus:border-gov-purple text-slate-800 dark:text-slate-200 transition"
                  />
                </div>

                {/* District & Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Delhi District</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-4 py-3 text-xs bg-nature-cream-light dark:bg-nature-moss/60 rounded-xl border border-nature-cream-dark dark:border-nature-moss-light/35 focus:outline-none focus:ring-2 focus:ring-gov-purple/20 focus:border-gov-purple text-slate-800 dark:text-slate-200 transition"
                    >
                      {delhiDistricts.map((d, i) => (
                        <option key={i} value={d} className="bg-slate-900">{d}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Landmark / Exact Location</label>
                      <button
                        type="button"
                        onClick={triggerGeolocation}
                        className="text-[10px] text-gov-blue hover:underline font-bold flex items-center"
                        disabled={locLoading}
                      >
                        {locLoading ? (
                          <>
                            <Loader className="w-3 h-3 mr-0.5 animate-spin" />
                            <span>Locating...</span>
                          </>
                        ) : (
                          <>
                            <MapPin className="w-3 h-3 mr-0.5" />
                            <span>GPS Location</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Road, Sector, or nearest landmark"
                      className="w-full px-4 py-3 text-xs bg-nature-cream-light dark:bg-nature-moss/60 rounded-xl border border-nature-cream-dark dark:border-nature-moss-light/35 focus:outline-none focus:ring-2 focus:ring-gov-purple/20 focus:border-gov-purple text-slate-800 dark:text-slate-200 transition"
                    />
                  </div>
                </div>

                {/* Leaflet Draggable Map */}
                <div className="space-y-1 mt-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Interactive Pin Location</label>
                  {reverseGeocoding && (
                    <div className="text-[10px] text-slate-400 flex items-center space-x-1.5 py-0.5">
                      <Loader className="w-3 h-3 animate-spin text-gov-blue" />
                      <span>Reverse-geocoding selected pin coordinates...</span>
                    </div>
                  )}
                  <div className="h-52 w-full rounded-xl overflow-hidden border border-nature-cream-dark dark:border-nature-moss-light/35 z-0 shadow-inner">
                    <MapContainer 
                      center={[mapCenter.lat, mapCenter.lng]} 
                      zoom={14} 
                      style={{ height: '100%', width: '100%' }}
                      scrollWheelZoom={false}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker
                        draggable={true}
                        eventHandlers={eventHandlers}
                        position={[gpsPosition.lat, gpsPosition.lng]}
                        ref={markerRef}
                        icon={customMarkerIcon}
                      />
                      <MapRecenter center={mapCenter} />
                    </MapContainer>
                  </div>
                  <p className="text-[10px] text-slate-400 italic">
                    💡 Drag the map pin to specify the exact spot of the grievance. Addresses update automatically.
                  </p>
                </div>

                {/* Upload Evidence Section */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Upload Evidence (Images or Videos)</label>
                  
                  <div 
                    onClick={() => document.getElementById('evidence-file-input').click()}
                    className="border-2 border-dashed border-nature-cream-dark dark:border-nature-moss-light/45 rounded-xl p-6 text-center hover:bg-slate-55/40 dark:hover:bg-slate-800/10 cursor-pointer transition flex flex-col items-center relative"
                  >
                    <input 
                      type="file" 
                      id="evidence-file-input"
                      className="hidden" 
                      accept="image/jpeg,image/png,image/jpg,image/webp,video/mp4,video/quicktime,video/webm"
                      capture="environment"
                      onChange={handleFileChange}
                    />
                    <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      {evidenceFile ? `Selected: ${evidenceFile.name}` : 'Click here to browse files or drag here'}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1">
                      Supports JPG, PNG, JPEG, WEBP images and MP4, MOV, WEBM videos up to 10MB
                    </span>
                  </div>

                  {uploadError && (
                    <p className="text-[11px] text-red-500 font-bold mt-1">{uploadError}</p>
                  )}

                  {evidencePreview && (
                    <div className="mt-3 p-3 bg-nature-cream/60 dark:bg-nature-moss/40 rounded-xl border border-nature-cream-dark dark:border-nature-moss-light/30 flex flex-col items-center space-y-2 relative">
                      <button 
                        type="button" 
                        onClick={(e) => {
                          e.stopPropagation();
                          setEvidenceFile(null);
                          setEvidencePreview(null);
                          setEvidenceUrl('');
                        }}
                        className="absolute top-2 right-2 bg-red-100 hover:bg-red-200 text-red-600 dark:bg-red-950/60 dark:hover:bg-red-900/60 p-1.5 rounded-full transition text-xs font-bold"
                        title="Remove attachment"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      
                      <p className="text-[10px] text-slate-400 self-start font-bold uppercase tracking-wider">Attachment Preview</p>
                      {evidencePreview.type === 'image' ? (
                        <img 
                          src={evidencePreview.url} 
                          alt="Evidence Preview" 
                          className="max-h-48 rounded-lg object-contain border dark:border-slate-800"
                        />
                      ) : (
                        <video 
                          src={evidencePreview.url} 
                          controls 
                          className="max-h-48 rounded-lg object-contain border dark:border-slate-800"
                        />
                      )}
                      <span className="text-[10px] text-slate-500 font-medium">
                        {(evidenceFile.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                  )}
                </div>

                {/* Duplicate grievance warning marquee */}
                {duplicateWarning && (
                  <div className="p-4 rounded-xl border border-gov-orange/20 bg-gov-orange/5 dark:border-gov-orange/10 dark:bg-gov-orange/5 text-xs font-semibold flex items-start space-x-2.5 text-gov-orange">
                    <AlertTriangle className="w-5 h-5 shrink-0 text-gov-orange animate-bounce" />
                    <div>
                      <p className="font-bold">Duplicate Alert Identified ({duplicateWarning.similarity || 'High'}% similarity)</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">A similar active grievance (#JS-{duplicateWarning.duplicateOfId}) exists in this area. You can link your voice to this concern to increase its priority level, preventing administration spam.</p>
                      <button
                        type="button"
                        className="mt-2 text-[10px] font-bold text-white bg-gov-orange hover:bg-gov-orange/90 px-3 py-1 rounded"
                        onClick={() => {
                          setSelectedComplaint({ id: duplicateWarning.duplicateOfId, title: duplicateWarning.matchTitle, status: duplicateWarning.matchStatus, district, location });
                          setCitizenTab('list');
                        }}
                      >
                        Link to Existing concern &rarr;
                      </button>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setCitizenTab('list')}
                    className="px-5 py-2.5 rounded-xl border border-nature-cream-dark dark:border-nature-moss-light/45 text-xs font-bold transition hover:bg-nature-cream-light dark:hover:bg-nature-moss-light"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl text-white bg-gov-purple text-xs font-bold transition hover:bg-gov-purple-dark flex items-center space-x-1"
                  >
                    <span>Submit Grievance</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>

              {/* AI Predictions Sidebar */}
              <div className="space-y-4">
                <div className="p-5 rounded-2xl border border-gov-purple/20 bg-gov-purple/5 dark:border-gov-purple/10 dark:bg-gov-purple/5 space-y-4">
                  <h3 className="font-extrabold text-xs uppercase text-gov-purple flex items-center">
                    <Sparkles className="w-4 h-4 mr-1.5 animate-pulse" />
                    Live AI Pre-Analysis
                  </h3>

                  {aiPredicting ? (
                    <div className="space-y-2 animate-pulse text-xs font-semibold py-8 text-center text-slate-400">
                      <Loader className="w-4 h-4 animate-spin mx-auto mb-1 text-gov-purple" />
                      <span>JanSamadhan NLP engine compiling...</span>
                    </div>
                  ) : predictedCat ? (
                    <div className="space-y-4 text-xs font-semibold">
                      <div className="p-3.5 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Routed Department</p>
                        <p className="text-slate-800 dark:text-slate-100 font-extrabold mt-1">{predictedDept}</p>
                      </div>
                      
                      <div className="p-3.5 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Predicted Category</p>
                        <p className="text-slate-800 dark:text-slate-100 font-extrabold mt-1">{predictedCat}</p>
                      </div>

                      <div className="p-3.5 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Estimated Urgency</p>
                        <span className={`px-2 py-0.5 inline-block text-[10px] rounded-full uppercase mt-1 font-bold ${
                          predictedPrio === 'CRITICAL' || predictedPrio === 'HIGH' 
                            ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' 
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                        }`}>
                          {predictedPrio}
                        </span>
                      </div>

                      <div className="p-3.5 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">AI Confidence Match</p>
                        <div className="flex items-center space-x-1.5 mt-1 font-extrabold text-gov-purple">
                          <span>{confidenceScore}%</span>
                          <span className="text-[9px] text-green-600 font-bold">(High Match)</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-slate-400 text-center py-8">
                      Provide a grievance description to launch natural language categorization and priority modeling tools.
                    </p>
                  )}
                </div>
              </div>

            </form>
          </>
        )}

        {/* TAB 3: PROFILE PAGE */}
        {citizenTab === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center">
                  Citizen Profile
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">View your verified citizen credentials and accessibility preferences.</p>
              </div>
              {!isEditingProfile && (
                <button
                  onClick={handleStartEditProfile}
                  className="px-4 py-2 text-xs font-bold text-white bg-gov-purple rounded-xl shadow hover:bg-gov-purple-dark transition flex items-center space-x-1"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {isEditingProfile ? (
                <form onSubmit={handleSaveProfile} className="md:col-span-2 glass-panel p-6 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40 space-y-6">
                  <div className="border-b pb-4 dark:border-slate-800 flex flex-col sm:flex-row items-center sm:space-x-6 space-y-4 sm:space-y-0">
                    
                    {/* Photo update camera preview container */}
                    <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-gov-purple bg-slate-200 dark:bg-slate-900 flex items-center justify-center shadow-inner">
                      {editProfilePhoto ? (
                        <img src={editProfilePhoto} alt="New Profile" className="w-full h-full object-cover" />
                      ) : editCameraActive ? (
                        <video ref={editVideoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                      ) : (
                        <div className="text-slate-400 text-center font-bold text-[9px] p-2 leading-tight">
                          No Photo
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 space-y-2 text-center sm:text-left">
                      <h3 className="text-sm font-bold text-slate-805 dark:text-slate-200">Update Profile Photo</h3>
                      {editCameraError && <p className="text-[10px] text-red-500 font-bold">{editCameraError}</p>}
                      <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                        {!editCameraActive && !editProfilePhoto && (
                          <button
                            type="button"
                            onClick={startEditCamera}
                            className="px-2.5 py-1.5 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-lg text-[9px] font-bold transition flex items-center space-x-1"
                          >
                            <Camera className="w-3 h-3" />
                            <span>Start Camera</span>
                          </button>
                        )}
                        {editCameraActive && (
                          <button
                            type="button"
                            onClick={captureEditPhoto}
                            className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[9px] font-bold transition flex items-center space-x-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>Capture</span>
                          </button>
                        )}
                        {editProfilePhoto && (
                          <button
                            type="button"
                            onClick={() => { setEditProfilePhoto(''); startEditCamera(); }}
                            className="px-2.5 py-1.5 bg-gov-orange hover:bg-gov-orange-dark text-white rounded-lg text-[9px] font-bold transition flex items-center space-x-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Retake</span>
                          </button>
                        )}
                        {!editProfilePhoto && (
                          <button
                            type="button"
                            onClick={simulateEditPhotoCapture}
                            className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[9px] font-bold hover:bg-slate-350 dark:hover:bg-slate-700 transition"
                          >
                            Simulate Photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {editProfileError && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-xl border border-red-150/40 font-bold flex items-center space-x-2 text-xs">
                      <Info className="w-4 h-4 text-red-550 shrink-0" />
                      <span>{editProfileError}</span>
                    </div>
                  )}

                  {editProfileSuccess && (
                    <div className="p-3 bg-green-50 dark:bg-green-950/20 text-green-700 rounded-xl border border-green-200/50 font-bold flex items-center space-x-2 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                      <span>{editProfileSuccess}</span>
                    </div>
                  )}

                  {/* Fields form */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-400 font-bold">Email Address</label>
                      <input
                        type="email"
                        required
                        value={editEmail}
                        onChange={e => setEditEmail(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-400 font-bold">Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={editPhone}
                        onChange={e => setEditPhone(e.target.value.replace(/\D/g, '').substring(0, 10))}
                        className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-400 font-bold">House / Flat / Block No.</label>
                      <input
                        type="text"
                        required
                        value={editHouseNo}
                        onChange={e => setEditHouseNo(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-400 font-bold">Street Name / Area</label>
                      <input
                        type="text"
                        required
                        value={editStreet}
                        onChange={e => setEditStreet(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-400 font-bold">Landmark</label>
                      <input
                        type="text"
                        value={editLandmark}
                        onChange={e => setEditLandmark(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-400 font-bold">Delhi District</label>
                      <select
                        value={editDistrict}
                        onChange={e => setEditDistrict(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border bg-slate-55 dark:bg-slate-950 focus:outline-none focus:border-gov-purple text-slate-800 dark:text-slate-200"
                      >
                        {delhiDistricts.map((d, i) => (
                          <option key={i} value={d} className="bg-slate-900">{d}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-400 font-bold">Pincode</label>
                      <input
                        type="text"
                        required
                        value={editPincode}
                        onChange={e => setEditPincode(e.target.value.replace(/\D/g, '').substring(0, 6))}
                        className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                      />
                    </div>

                    <div className="space-y-1 flex flex-col justify-end">
                      <div className="flex justify-between items-center">
                        <label className="text-slate-600 dark:text-slate-400 font-bold">GPS Coordinates</label>
                        <button
                          type="button"
                          onClick={handleEditUseCurrentLocation}
                          disabled={editLocLoading}
                          className="text-[10px] text-gov-blue hover:underline font-bold flex items-center"
                        >
                          {editLocLoading ? "Locating..." : "Use Current GPS Location"}
                        </button>
                      </div>
                      <div className="p-2 rounded-xl border bg-slate-100 dark:bg-slate-900 font-mono text-[10px] flex items-center justify-between text-slate-500">
                        <span>Lat: {editLatitude ? editLatitude.toFixed(6) : "Not Set"}</span>
                        <span>Lng: {editLongitude ? editLongitude.toFixed(6) : "Not Set"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Leaflet Draggable Map */}
                  <div className="space-y-1 mt-2">
                    <label className="text-xs font-bold text-slate-505 dark:text-slate-400">Drag Pin to Set Default Coordinates <span className="text-red-500">*</span></label>
                    <div className="h-40 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 z-0">
                      <MapContainer 
                        center={[profileMapCenter.lat, profileMapCenter.lng]} 
                        zoom={14} 
                        style={{ height: '100%', width: '100%' }}
                        scrollWheelZoom={false}
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <Marker
                          draggable={true}
                          eventHandlers={profileEditEventHandlers}
                          position={[editLatitude || profileMapCenter.lat, editLongitude || profileMapCenter.lng]}
                          ref={editMarkerRef}
                          icon={customMarkerIcon}
                        />
                        <MapRecenter center={profileMapCenter} />
                      </MapContainer>
                    </div>
                  </div>

                  {/* Password section */}
                  <div className="border-t pt-4 dark:border-slate-800 space-y-3">
                    <h3 className="text-xs font-bold text-slate-650 dark:text-slate-350 uppercase tracking-wider flex items-center">
                      <Key className="w-4 h-4 mr-1 text-gov-orange" />
                      <span>Change Security Password (Optional)</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
                      <div className="space-y-1">
                        <label className="text-slate-600 dark:text-slate-400 font-bold">New Password</label>
                        <input
                          type="password"
                          value={editPassword}
                          onChange={e => setEditPassword(e.target.value)}
                          placeholder="•••••••• (leave blank to keep current)"
                          className="w-full px-3 py-2.5 rounded-xl border bg-slate-55 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-600 dark:text-slate-400 font-bold">Confirm New Password</label>
                        <input
                          type="password"
                          value={editConfirmPassword}
                          onChange={e => setEditConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2.5 rounded-xl border bg-slate-55 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit buttons */}
                  <div className="flex justify-end space-x-3 border-t pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition text-slate-600 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={editProfileLoading}
                      className="px-4 py-2 text-white bg-gov-purple hover:bg-gov-purple-dark rounded-xl text-xs font-bold transition flex items-center space-x-1"
                    >
                      {editProfileLoading ? (
                        <Loader className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>Save Changes</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* Profile info card (Normal View) */
                <div className="md:col-span-2 glass-panel p-6 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40 space-y-6">
                  <div className="flex items-center space-x-4 pb-4 border-b dark:border-slate-800">
                    {user?.profile_photo ? (
                      <img src={user.profile_photo} alt="Profile" className="w-16 h-16 rounded-2xl object-cover border dark:border-slate-800 shadow" />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-gov-purple to-gov-blue flex items-center justify-center font-extrabold text-white text-2xl shadow">
                        {user ? user.name[0].toUpperCase() : 'C'}
                      </div>
                    )}
                    <div>
                      <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">{user?.name || 'Vinayak Rathi'}</h2>
                      <div className="flex items-center space-x-1.5 mt-1">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300 border border-green-200 dark:border-green-900/50 flex items-center space-x-1">
                          <UserCheck className="w-2.5 h-2.5" />
                          <span>Aadhaar Verified</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900/50">
                          Citizen Account
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs font-semibold">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Email Address</p>
                      <p className="text-slate-800 dark:text-slate-200 mt-0.5">{user?.email || 'citizen@gmail.com'}</p>
                    </div>
                    
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Phone Number</p>
                      <p className="text-slate-800 dark:text-slate-200 mt-0.5">{user?.phone || '+91 99999 99999'}</p>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider flex items-center space-x-1">
                        <Lock className="w-3 h-3 text-emerald-500" />
                        <span>Aadhaar Reference</span>
                      </p>
                      <p className="text-slate-850 dark:text-slate-300 mt-0.5 select-none font-mono">XXXX-XXXX-8821</p>
                      <span className="text-[8px] text-slate-400 uppercase font-bold tracking-wider leading-none">Protected by UIDAI & NCT Gov</span>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Registered District</p>
                      <p className="text-slate-800 dark:text-slate-200 mt-0.5">{user?.district || 'Not specified'}</p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Registered Address</p>
                      <p className="text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                        {user?.street 
                          ? `${user.house_no ? user.house_no + ', ' : ''}${user.street}${user.landmark ? ' (near ' + user.landmark + ')' : ''}, Pincode: ${user.pincode || ''}, State: ${user.state || 'Delhi'}` 
                          : 'No address details provided.'}
                      </p>
                    </div>

                    {user?.latitude && (
                      <div className="sm:col-span-2">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Default Location Pin Coordinates</p>
                        <p className="text-slate-800 dark:text-slate-200 mt-0.5 font-mono">
                          Latitude: {user.latitude.toFixed(6)} • Longitude: {user.longitude.toFixed(6)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Accessibility settings info & tips */}
              <div className="space-y-4">
                <div className="p-5 rounded-2xl border border-gov-purple/20 bg-gov-purple/5 dark:border-gov-purple/10 dark:bg-gov-purple/5 space-y-4">
                  <h3 className="font-extrabold text-xs uppercase text-gov-purple flex items-center">
                    <Info className="w-4 h-4 mr-1.5" />
                    Portal Accessibility
                  </h3>
                  <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Delhi JanSamadhan is designed with senior citizens and accessibility in mind.
                  </p>
                  
                  <div className="space-y-3 text-xs font-semibold">
                    <div className="p-3 bg-white dark:bg-slate-900 border rounded-xl flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Current Font Size</p>
                        <p className="text-slate-800 dark:text-slate-200 capitalize mt-0.5">
                          {fontSize === 'sm' ? 'Small' : fontSize === 'lg' ? 'Large' : 'Medium (Default)'}
                        </p>
                      </div>
                      <span className="text-xl text-gov-purple font-bold">A</span>
                    </div>

                    <div className="p-3 bg-white dark:bg-slate-900 border rounded-xl flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">High Contrast Mode</p>
                        <p className="text-slate-800 dark:text-slate-200 mt-0.5">
                          {theme === 'dark' ? 'Enabled (Dark)' : 'Disabled (Light)'}
                        </p>
                      </div>
                      <span className="text-base text-gov-purple">🌓</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    💡 You can change these preferences at any time using the accessibility toolbar in the top navigation header.
                  </p>
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {/* TAB 4: NOTIFICATIONS PAGE */}
        {citizenTab === 'notifications' && (
          <NotificationCenter />
        )}

      </AnimatePresence>

      {/* Pre-Submission AI Review Modal */}
      <AnimatePresence>
        {showReviewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-nature-cream-light dark:bg-slate-900 rounded-3xl border border-nature-cream-dark dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-gov-purple via-emerald-800 to-gov-blue p-6 text-white relative">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-white/10 rounded-xl">
                    <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg">AI Pre-Submission Review</h3>
                    <p className="text-[10px] text-slate-200 mt-0.5 font-bold uppercase tracking-wider">JanSamadhan Diagnostics Verification</p>
                  </div>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs font-semibold">
                
                {/* AI Summary Card */}
                <div className="p-4 bg-white dark:bg-slate-950/40 border rounded-2xl border-nature-cream-dark dark:border-nature-moss-light/35 shadow-sm space-y-3">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Grievance Summary</p>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-1">{description}</p>
                  </div>
                </div>

                {/* AI Diagnostics details */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                    <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Predicted Department</p>
                    <p className="text-slate-800 dark:text-slate-100 font-extrabold mt-1">{predictedDept || 'General Administration'}</p>
                  </div>

                  <div className="p-3 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                    <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Predicted Category</p>
                    <p className="text-slate-800 dark:text-slate-100 font-extrabold mt-1">{predictedCat || 'General Grievance'}</p>
                  </div>

                  <div className="p-3 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                    <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Urgency & Priority</p>
                    <span className={`px-2 py-0.5 inline-block text-[9px] rounded-full uppercase mt-1 font-bold ${
                      predictedPrio === 'CRITICAL' || predictedPrio === 'HIGH' 
                        ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' 
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                    }`}>
                      {predictedPrio || 'MEDIUM'}
                    </span>
                  </div>

                  <div className="p-3 bg-nature-cream dark:bg-nature-moss border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm">
                    <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">AI Confidence Score</p>
                    <div className="flex items-center space-x-1.5 mt-1">
                      <span className="font-extrabold text-gov-purple">{confidenceScore || 92}%</span>
                      <span className="text-[9px] text-green-600 font-bold">(High Match)</span>
                    </div>
                  </div>
                </div>

                {/* Location Detail */}
                <div className="p-3.5 bg-white dark:bg-slate-950/40 border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm space-y-1">
                  <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Geocoded Landmark & Location</p>
                  <p className="text-slate-800 dark:text-slate-100 font-bold">{location}</p>
                  <p className="text-[10px] text-slate-400 font-medium">Coordinates: {gpsPosition.lat.toFixed(6)}, {gpsPosition.lng.toFixed(6)}</p>
                </div>

                {/* Evidence Attached */}
                {evidenceFile && (
                  <div className="p-3 bg-white dark:bg-slate-950/40 border border-nature-cream-dark/40 dark:border-nature-moss-light/30 rounded-xl shadow-sm flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-gov-purple" />
                      <span className="text-slate-700 dark:text-slate-300 truncate max-w-[200px]">{evidenceFile.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-bold">{(evidenceFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                  </div>
                )}

                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-950/50 rounded-xl text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
                  🌱 **JanSamadhan Citizen Pledge:** By filing this report, I verify that the incident described is authentic and located within the National Capital Territory (NCT) of Delhi.
                </div>

              </div>

              {/* Actions Footer */}
              <div className="p-6 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end space-x-3 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-300"
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={handleFormSubmit}
                  className="px-5 py-2.5 rounded-xl text-white bg-gov-purple hover:bg-gov-purple-dark transition shadow-lg shadow-emerald-500/10 flex items-center space-x-1"
                >
                  <span>Confirm & Submit</span>
                  <CheckCircle className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
