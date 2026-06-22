import React, { useState, useRef, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import RoleCard from './components/RoleCard';
import Chatbot from './components/Chatbot';
import Home from './pages/Home';
import CitizenPortal from './pages/CitizenPortal';
import OfficerPortal from './pages/OfficerPortal';
import CMPortal from './pages/CMPortal';
import NotificationCenter from './pages/NotificationCenter';
import {
  X, LogIn, LogOut, UserPlus, Info, CheckCircle2,
  User, ShieldCheck, Crown, HelpCircle, LayoutDashboard, Home as HomeIcon,
  Loader, Check, ArrowRight, MapPin, Camera, RefreshCw, CameraOff, AlertTriangle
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

function MapRecenter({ center }) {
  const map = useMapEvents({});
  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], 14, { animate: true });
    }
  }, [center, map]);
  return null;
}

function MainAppLayout() {
  const { user, login, registerUser, logout, t, fontSize, viewOverride, setViewOverride } = useApp();

  // Auth Dialog state
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authRole, setAuthRole] = useState(null); // 'citizen' | 'officer' | 'cm'

  // Input fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Redesigned Citizen Registration Form States
  const [regStep, setRegStep] = useState(1); // 1: Contact details, 2: Address details, 3: Security & Consent
  const [houseNo, setHouseNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [district, setDistrict] = useState('New Delhi');
  const [stateName, setStateName] = useState('Delhi');
  const [pincode, setPincode] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  // OTP Verification States
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpVerifyLoading, setOtpVerifyLoading] = useState(false);
  const [otpError, setOtpError] = useState('');

  // Password Confirmation
  const [confirmPassword, setConfirmPassword] = useState('');

  // Consent & Captcha
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [captchaChecked, setCaptchaChecked] = useState(false);
  const [captchaLoading, setCaptchaLoading] = useState(false);

  const delhiDistricts = [
    "Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi",
    "North West Delhi", "Shahdara", "South Delhi", "South East Delhi", "South West Delhi", "West Delhi"
  ];

  // Camera & Location States
  const [profilePhoto, setProfilePhoto] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [mapCenter, setMapCenter] = useState({ lat: 28.6139, lng: 77.2090 });

  const startCamera = async () => {
    setCameraError('');
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraError("Could not access camera. Please allow permissions or use simulated capture.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 320;
      canvas.height = video.videoHeight || 240;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setProfilePhoto(dataUrl);
      stopCamera();
    }
  };

  const simulatePhotoCapture = () => {
    const mockPhoto = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%234f46e5"/><circle cx="50" cy="35" r="20" fill="%23ffffff"/><path d="M20 80c0-15 15-20 30-20s30 5 30 20z" fill="%23ffffff"/></svg>`;
    setProfilePhoto(mockPhoto);
    stopCamera();
  };

  useEffect(() => {
    if (!authOpen) {
      stopCamera();
    }
  }, [authOpen]);

  const regMarkerRef = useRef(null);
  const regEventHandlers = React.useMemo(
    () => ({
      async dragend() {
        const marker = regMarkerRef.current;
        if (marker != null) {
          const latLng = marker.getLatLng();
          setLatitude(latLng.lat);
          setLongitude(latLng.lng);

          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latLng.lat}&lon=${latLng.lng}`, {
              headers: { 'Accept-Language': 'en', 'User-Agent': 'DelhiJanSamadhanAI/1.0' }
            });
            if (res.ok) {
              const data = await res.json();
              const addr = data.address || {};
              setHouseNo(addr.house_number || addr.building || '');
              setStreet(addr.road || addr.suburb || '');
              setLandmark(addr.neighbourhood || addr.city_district || '');

              if (addr.postcode) {
                const pin = addr.postcode.replace(/\D/g, '');
                if (pin.length === 6) setPincode(pin);
              }
              if (addr.state) {
                setStateName(addr.state);
              }

              const county = addr.county || addr.city_district || '';
              const matchedDist = delhiDistricts.find(d => county.toLowerCase().includes(d.toLowerCase()) || d.toLowerCase().includes(county.toLowerCase()));
              if (matchedDist) setDistrict(matchedDist);
            }
          } catch (e) {
            console.error("GPS drag geocode error:", e);
          }
        }
      },
    }),
    [delhiDistricts],
  );

  // OTP countdown timer
  useEffect(() => {
    let interval;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [otpTimer]);

  const handleSendOtp = async () => {
    if (!email || !email.includes('@')) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    setOtpLoading(true);
    setOtpError('');
    setErrorMsg('');

    // Simulate OTP sending
    setTimeout(() => {
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      setGeneratedOtp(code);
      setOtpSent(true);
      setOtpTimer(60);
      setOtpLoading(false);

      // Showcase OTP mock code
      alert(`[JanSamadhan SECURE] Verification OTP sent to ${email}: ${code}`);
    }, 1200);
  };

  const handleVerifyOtp = async () => {
    if (!otpInput) {
      setOtpError("Please enter the OTP.");
      return;
    }
    setOtpVerifyLoading(true);
    setOtpError('');

    setTimeout(() => {
      if (otpInput === generatedOtp) {
        setOtpVerified(true);
        setOtpError('');
      } else {
        setOtpError("Invalid OTP. Please try again or resend.");
      }
      setOtpVerifyLoading(false);
    }, 1000);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setGpsLoading(true);
    setErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLatitude(latitude);
        setLongitude(longitude);

        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`, {
            headers: { 'Accept-Language': 'en', 'User-Agent': 'DelhiJanSamadhanAI/1.0' }
          });
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            setHouseNo(addr.house_number || addr.building || '');
            setStreet(addr.road || addr.suburb || '');
            setLandmark(addr.neighbourhood || addr.city_district || '');

            if (addr.postcode) {
              const pin = addr.postcode.replace(/\D/g, '');
              if (pin.length === 6) setPincode(pin);
            }
            if (addr.state) {
              setStateName(addr.state);
            }

            const county = addr.county || addr.city_district || '';
            const matchedDist = delhiDistricts.find(d => county.toLowerCase().includes(d.toLowerCase()) || d.toLowerCase().includes(county.toLowerCase()));
            if (matchedDist) setDistrict(matchedDist);
          }
        } catch (e) {
          console.error("GPS Geocode error: ", e);
        } finally {
          setGpsLoading(false);
        }
      },
      (error) => {
        console.error("GPS position access denied: ", error);
        setGpsLoading(false);
        alert("Failed to access your location. Please check browser permissions or enter details manually.");
      }
    );
  };

  const handlePhoneChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    if (val.length <= 10) setPhone(val);
  };

  const handlePincodeChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    if (val.length <= 6) setPincode(val);
  };

  // Password rules validation
  const passHasMinLength = password.length >= 8;
  const passHasUppercase = /[A-Z]/.test(password);
  const passHasLowercase = /[a-z]/.test(password);
  const passHasNumber = /[0-9]/.test(password);
  const passHasSpecial = /[^A-Za-z0-9]/.test(password);
  const passwordsMatch = password === confirmPassword && password.length > 0;
  const isPasswordValid = passHasMinLength && passHasUppercase && passHasLowercase && passHasNumber && passHasSpecial;

  const handleCaptchaCheck = () => {
    if (captchaChecked) return;
    setCaptchaLoading(true);
    setTimeout(() => {
      setCaptchaChecked(true);
      setCaptchaLoading(false);
    }, 1200);
  };

  const statsRef = useRef(null);

  const scrollToStats = () => {
    if (statsRef.current) {
      statsRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenAuth = (mode = 'login', role = 'citizen') => {
    setAuthMode(mode);
    setAuthRole(role);
    setErrorMsg('');
    setSuccessMsg('');
    setRegStep(1); // Reset registration wizard to Step 1
    setAuthOpen(true);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (authMode === 'login') {
      const res = await login(email, password);
      if (res.success) {
        setSuccessMsg("Success! Access granted.");
        setTimeout(() => {
          setAuthOpen(false);
          setViewOverride(null); // reset overrides
          clearForm();
        }, 1000);
      } else {
        setErrorMsg(res.message || "Invalid credentials.");
      }
    } else {
      // Validate registration inputs
      if (phone.length !== 10) {
        setErrorMsg("Mobile number must be exactly 10 digits.");
        return;
      }
      if (!otpVerified) {
        setErrorMsg("Email verification via OTP is mandatory.");
        return;
      }
      if (!profilePhoto) {
        setErrorMsg("Live photo capture is mandatory. Please capture or simulate capture.");
        return;
      }
      if (!houseNo || !street || !pincode || pincode.length !== 6) {
        setErrorMsg("Please complete all mandatory address fields with a 6-digit Pincode.");
        return;
      }
      if (!latitude || !longitude) {
        setErrorMsg("GPS Current Location is mandatory. Please capture location or set pin on map.");
        return;
      }
      if (!isPasswordValid) {
        setErrorMsg("Password security criteria not satisfied.");
        return;
      }
      if (!passwordsMatch) {
        setErrorMsg("Passwords do not match.");
        return;
      }
      if (!termsAccepted) {
        setErrorMsg("Please accept the Terms & Conditions.");
        return;
      }
      if (!captchaChecked) {
        setErrorMsg("reCAPTCHA validation is required.");
        return;
      }

      const addressData = {
        house_no: houseNo,
        street,
        landmark,
        district,
        state: stateName,
        pincode,
        latitude,
        longitude,
        profile_photo: profilePhoto
      };

      const res = await registerUser(name, email, phone, password, addressData);
      if (res.success) {
        setSuccessMsg("Citizen registered successfully.");
        setTimeout(() => {
          setAuthOpen(false);
          setViewOverride(null);
          clearForm();
        }, 1000);
      } else {
        setErrorMsg(res.message || "Registration failed.");
      }
    }
  };

  const clearForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setConfirmPassword('');
    setRegStep(1);
    setHouseNo('');
    setStreet('');
    setLandmark('');
    setDistrict('New Delhi');
    setStateName('Delhi');
    setPincode('');
    setLatitude(null);
    setLongitude(null);
    setOtpSent(false);
    setOtpVerified(false);
    setOtpInput('');
    setGeneratedOtp('');
    setOtpTimer(0);
    setTermsAccepted(false);
    setCaptchaChecked(false);
    setErrorMsg('');
    setSuccessMsg('');
    setProfilePhoto('');
    setCameraError('');
    stopCamera();
  };

  // Helper shortcuts for fast evaluation
  const fillTestCredentials = (role) => {
    setErrorMsg('');
    if (role === 'cm') {
      setEmail('cm@delhi.gov.in');
      setPassword('cm123');
      setAuthRole('cm');
    } else if (role === 'officer') {
      setEmail('officer.roads@delhi.gov.in');
      setPassword('officer123');
      setAuthRole('officer');
    } else {
      setEmail('citizen@gmail.com');
      setPassword('citizen123');
      setAuthRole('citizen');
    }
  };

  // Determine current active page
  const renderActivePage = () => {
    if (viewOverride === 'notifications' && user) {
      return <NotificationCenter />;
    }

    if (viewOverride === 'public' || !user) {
      return (
        <>
          <Home onOpenAuth={handleOpenAuth} onTrackScroll={scrollToStats} />
          <div ref={statsRef} />
        </>
      );
    }

    switch (user.role) {
      case 'citizen':
        return <CitizenPortal />;
      case 'officer':
        return <OfficerPortal />;
      case 'cm':
        return <CMPortal />;
      default:
        return null;
    }
  };

  return (
    <div className={`min-h-full flex flex-col bg-nature-cream-light dark:bg-nature-moss-dark text-slate-800 dark:text-slate-100 transition-colors font-scale-${fontSize} font-sans`}>
      {/* 1. Header Toolbar */}
      {!(user && user.role?.toLowerCase() === 'cm') && <Navbar onOpenAuth={handleOpenAuth} />}

      {/* 2. Logged-in Navigation Overrides Tab */}
      {user && user.role?.toLowerCase() === 'cm' && (
        <div className="flex items-center justify-end py-2.5 px-4 sm:px-6 lg:px-8">
          <button
            onClick={logout}
            className="flex items-center space-x-1.5 px-3 py-1 border border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      )}

      {/* 3. Core Page Content */}
      <main className="flex-1 flex flex-col">
        {renderActivePage()}
      </main>

      {/* 4. Footer Section */}
      <footer className="w-full py-6 border-t border-nature-cream-dark/50 dark:border-nature-moss-light bg-nature-cream/60 dark:bg-nature-moss-light/80 text-center text-xs text-slate-400 dark:text-slate-500 font-semibold tracking-wide">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>&copy; 2026 Chief Minister Grievance Cell, Government of NCT of Delhi.</p>
          <div className="flex space-x-4">
            <a href="#" className="hover:underline hover:text-gov-purple">Privacy Policy</a>
            <a href="#" className="hover:underline hover:text-gov-purple">Accessibility Statement</a>
            <a href="#" className="hover:underline hover:text-gov-purple">Helpdesk Support</a>
          </div>
        </div>
      </footer>

      {/* 5. Conversational Chatbot */}
      <Chatbot />

      {/* 6. Authentication Overlay Dialog Modal */}
      <AnimatePresence>
        {authOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full ${authMode === 'register' ? 'max-w-2xl' : 'max-w-md'} bg-white/20 dark:bg-slate-900/30 rounded-3xl border border-slate-200 dark:border-slate-800 backdrop-blur-lg shadow-2xl overflow-hidden flex flex-col transition-all duration-300`}
            >
              {/* Header Gradient */}
              <div className="bg-gradient-to-r from-gov-purple via-emerald-800 to-gov-blue p-6 text-white relative">
                <button
                  type="button"
                  onClick={() => setAuthOpen(false)}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-white/10 rounded-xl">
                    {authMode === 'login' ? <LogIn className="w-6 h-6" /> : <UserPlus className="w-6 h-6 text-emerald-300" />}
                  </div>
                  <div className="flex flex-col w-full">

                    <h3 className="font-extrabold text-lg">
                      {authRole ? (
                        authRole === 'citizen'
                          ? 'Citizen Secure Sign In'
                          : authRole === 'officer'
                            ? 'Officer Secure Sign In'
                            : 'CM Secure Sign In'
                      ) : 'Sign In'}
                    </h3>
                  </div>
                  <p className="text-[10px] text-slate-200 mt-0.5 font-bold uppercase tracking-wider">
                    Official Gateway • NCT of Delhi
                  </p>
                </div>
              </div>

              {/* Form Body */}
              <form onSubmit={handleAuthSubmit} className="p-6 space-y-4 text-xs font-semibold">

                {/* Wizard Steps Progress Indicator */}
                {authMode === 'register' && (
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold">
                    <div className="flex items-center space-x-1.5">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-white ${regStep >= 1 ? 'bg-gov-purple font-extrabold' : 'bg-slate-200'}`}>1</span>
                      <span className={regStep >= 1 ? 'text-gov-purple font-extrabold' : 'text-slate-400'}>Contact</span>
                    </div>
                    <div className="flex-1 h-0.5 mx-2 bg-slate-200 dark:bg-slate-800"></div>
                    <div className="flex items-center space-x-1.5">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-white ${regStep >= 2 ? 'bg-gov-purple font-extrabold' : 'bg-slate-200'}`}>2</span>
                      <span className={regStep >= 2 ? 'text-gov-purple font-extrabold' : 'text-slate-400'}>Address</span>
                    </div>
                    <div className="flex-1 h-0.5 mx-2 bg-slate-200 dark:bg-slate-800"></div>
                    <div className="flex items-center space-x-1.5">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-white ${regStep >= 3 ? 'bg-gov-purple font-extrabold' : 'bg-slate-200'}`}>3</span>
                      <span className={regStep >= 3 ? 'text-gov-purple font-extrabold' : 'text-slate-400'}>Security</span>
                    </div>
                  </div>
                )}

                {/* Feedbacks */}
                {errorMsg && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-xl border border-red-150/40 font-bold flex items-center space-x-2">
                    <Info className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {successMsg && (
                  <div className="p-3 bg-green-50 dark:bg-green-950/20 text-green-650 rounded-xl border border-green-200 font-bold flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {/* ================= LOGIN MODE ================= */}
                {authMode === 'login' && (
                  <div className="space-y-4">
                    {/* Role selection */}
                    {!authRole && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <RoleCard title="Citizen" icon={<User className="w-6 h-6" />} onSelect={() => setAuthRole('citizen')} />
                        <RoleCard title="Officer" icon={<ShieldCheck className="w-6 h-6" />} onSelect={() => setAuthRole('officer')} />
                        <RoleCard title="CM" icon={<Crown className="w-6 h-6" />} onSelect={() => setAuthRole('cm')} />
                      </div>
                    )}
                    {/* Email/Password after role selected */}
                    {authRole && (
                      <>
                        <div className="space-y-1">
                          <label className="text-slate-600 dark:text-slate-400 font-bold">Email Address</label>
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full px-4 py-3 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-slate-600 dark:text-slate-400 font-bold">Password</label>
                          <input
                            type="password"
                            required
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full px-4 py-3 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                          />
                        </div>
                        {/* Test credentials buttons */}
                        <div className="flex space-x-2 mt-2">
                          <button type="button" onClick={() => fillTestCredentials('citizen')} className="px-3 py-1 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-lg text-xs">Citizen</button>
                          <button type="button" onClick={() => fillTestCredentials('officer')} className="px-3 py-1 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-lg text-xs">Officer</button>
                          <button type="button" onClick={() => fillTestCredentials('cm')} className="px-3 py-1 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-lg text-xs">CM</button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* ================= REGISTER MODE (Multi-Step) ================= */}
                {authMode === 'register' && (
                  <div>
                    {/* STEP 1: CONTACT DETAILS */}
                    {regStep === 1 && (
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <label className="text-slate-600 dark:text-slate-400 font-bold">Full Name</label>
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full px-4 py-3 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-600 dark:text-slate-400 font-bold">Mobile Number</label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={handlePhoneChange}
                            placeholder="10-digit mobile number"
                            className="w-full px-4 py-3 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                          />
                          <p className="text-[10px] text-slate-400 italic">Accepts digits only (exactly 10 digits).</p>
                        </div>

                        {/* Email Verification Flow */}
                        <div className="space-y-1">
                          <label className="text-slate-600 dark:text-slate-400 font-bold">Email Address</label>
                          <div className="flex space-x-2">
                            <input
                              type="email"
                              required
                              disabled={otpVerified}
                              value={email}
                              onChange={e => setEmail(e.target.value)}
                              placeholder="name@gmail.com"
                              className="flex-1 px-4 py-3 rounded-xl border bg-slate-55 dark:bg-slate-950 focus:outline-none focus:border-gov-purple disabled:opacity-75 disabled:bg-slate-100 dark:disabled:bg-slate-900"
                            />
                            {!otpVerified && (
                              <button
                                type="button"
                                onClick={handleSendOtp}
                                disabled={otpLoading || !email || !email.includes('@') || otpTimer > 0}
                                className="px-4 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-xl text-xs font-bold transition disabled:opacity-50 flex items-center justify-center space-x-1"
                              >
                                {otpLoading ? (
                                  <Loader className="w-3.5 h-3.5 animate-spin" />
                                ) : otpTimer > 0 ? (
                                  <span>Resend ({otpTimer}s)</span>
                                ) : (
                                  <span>Send OTP</span>
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* OTP Verification Input */}
                        {otpSent && !otpVerified && (
                          <div className="p-4 rounded-xl border bg-nature-cream/65 dark:bg-nature-moss/30 border-nature-cream-dark/40 dark:border-nature-moss-light/20 space-y-2">
                            <label className="text-gov-purple font-bold text-[10px] uppercase tracking-wider block">Verify Email OTP</label>
                            <div className="flex space-x-2">
                              <input
                                type="text"
                                maxLength="4"
                                value={otpInput}
                                onChange={e => setOtpInput(e.target.value.replace(/\D/g, ''))}
                                placeholder="Enter 4-digit OTP"
                                className="flex-1 px-3 py-2 text-center text-sm font-extrabold rounded-lg border bg-white dark:bg-slate-950 focus:outline-none focus:border-gov-purple tracking-widest"
                              />
                              <button
                                type="button"
                                onClick={handleVerifyOtp}
                                disabled={otpVerifyLoading || otpInput.length !== 4}
                                className="px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition disabled:opacity-50 flex items-center justify-center"
                              >
                                {otpVerifyLoading ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <span>Verify</span>}
                              </button>
                            </div>
                            {otpError && <p className="text-[10px] text-red-500 font-bold">{otpError}</p>}
                            <p className="text-[10px] text-slate-400 italic">
                              A verification code has been dispatched to your email address. Please input the code to unlock step 2.
                            </p>
                          </div>
                        )}

                        {otpVerified && (
                          <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 text-green-700 dark:text-green-300 rounded-xl flex items-center space-x-2 font-bold">
                            <Check className="w-4 h-4 text-green-500 shrink-0" />
                            <span>Email Verified successfully.</span>
                          </div>
                        )}

                        {/* Live Photo Capture Component */}
                        <div className="p-4 rounded-xl border bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 space-y-3">
                          <label className="text-slate-650 dark:text-slate-300 font-bold block">
                            Live Photo ID Verification <span className="text-red-500">*</span>
                          </label>

                          <div className="relative w-48 h-48 mx-auto rounded-full overflow-hidden border-4 border-gov-purple bg-slate-200 dark:bg-slate-900 flex items-center justify-center shadow-inner">
                            {profilePhoto ? (
                              <img src={profilePhoto} alt="Live Capture" className="w-full h-full object-cover" />
                            ) : cameraActive ? (
                              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                            ) : (
                              <div className="text-center text-slate-400 p-4">
                                <CameraOff className="w-10 h-10 mx-auto mb-1 text-slate-350" />
                                <span className="text-[10px] leading-tight block">Camera is inactive</span>
                              </div>
                            )}
                          </div>

                          {cameraError && (
                            <p className="text-[10px] text-red-550 font-bold text-center">{cameraError}</p>
                          )}

                          <div className="flex justify-center space-x-2">
                            {!profilePhoto && !cameraActive && (
                              <button
                                type="button"
                                onClick={startCamera}
                                className="px-3 py-1.5 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-lg text-[10px] font-bold transition flex items-center space-x-1"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                <span>Start Camera</span>
                              </button>
                            )}

                            {cameraActive && (
                              <button
                                type="button"
                                onClick={capturePhoto}
                                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[10px] font-bold transition flex items-center space-x-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Capture Photo</span>
                              </button>
                            )}

                            {profilePhoto && (
                              <button
                                type="button"
                                onClick={() => { setProfilePhoto(''); startCamera(); }}
                                className="px-3 py-1.5 bg-gov-orange hover:bg-gov-orange-dark text-white rounded-lg text-[10px] font-bold transition flex items-center space-x-1"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Retake Photo</span>
                              </button>
                            )}

                            {!profilePhoto && (
                              <button
                                type="button"
                                onClick={simulatePhotoCapture}
                                className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold transition"
                              >
                                Simulate Camera
                              </button>
                            )}
                          </div>

                          <p className="text-[10px] text-slate-400 italic text-center leading-normal">
                            💡 Capture a live picture. Face forward, ensure clear lighting, and align within the frame.
                          </p>
                        </div>

                        {/* Step 1 Actions */}
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => { stopCamera(); setRegStep(2); }}
                            disabled={!name || phone.length !== 10 || !otpVerified || !profilePhoto}
                            className="w-full py-3 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-xl text-xs font-bold transition disabled:opacity-50 flex items-center justify-center space-x-1.5"
                          >
                            <span>Next: Address Details</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* STEP 2: ADDRESS & LOCATION DETAILS */}
                    {regStep === 2 && (
                      <div className="space-y-4">

                        {/* GPS Address detection */}
                        <div className="p-4 rounded-xl border border-gov-blue/20 bg-gov-blue/5 dark:border-gov-blue/10 dark:bg-gov-blue/5 space-y-2 text-center">
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal font-medium">
                            You can leverage browser Geolocation services to auto-populate address attributes.
                          </p>
                          <button
                            type="button"
                            onClick={handleUseCurrentLocation}
                            disabled={gpsLoading}
                            className="mx-auto px-4 py-2 bg-gov-blue hover:bg-gov-blue-dark text-white rounded-xl text-[11px] font-bold transition disabled:opacity-55 flex items-center justify-center space-x-1.5 shadow-sm"
                          >
                            {gpsLoading ? (
                              <>
                                <Loader className="w-3.5 h-3.5 animate-spin" />
                                <span>Capturing location...</span>
                              </>
                            ) : (
                              <>
                                <MapPin className="w-3.5 h-3.5" />
                                <span>Use Current Location</span>
                              </>
                            )}
                          </button>
                          {latitude && longitude && (
                            <p className="text-[9px] text-slate-400 font-bold">
                              Coords captured: {latitude.toFixed(6)}, {longitude.toFixed(6)}
                            </p>
                          )}
                        </div>

                        {/* Fields Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">House / Flat / Block No.</label>
                            <input
                              type="text"
                              required
                              value={houseNo}
                              onChange={e => setHouseNo(e.target.value)}
                              placeholder="e.g. Flat 302, Block C"
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">Street Name / Area</label>
                            <input
                              type="text"
                              required
                              value={street}
                              onChange={e => setStreet(e.target.value)}
                              placeholder="e.g. Ring Road, Lajpat Nagar"
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">Landmark</label>
                            <input
                              type="text"
                              value={landmark}
                              onChange={e => setLandmark(e.target.value)}
                              placeholder="e.g. Near Lajpat Nagar Metro Station"
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">Delhi District</label>
                            <select
                              value={district}
                              onChange={e => setDistrict(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple text-slate-800 dark:text-slate-200"
                            >
                              {delhiDistricts.map((d, i) => (
                                <option key={i} value={d} className="bg-slate-900">{d}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">State</label>
                            <input
                              type="text"
                              disabled
                              value={stateName}
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-100 dark:bg-slate-900 text-slate-500 focus:outline-none border-slate-200 dark:border-slate-800 cursor-not-allowed"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">Pincode</label>
                            <input
                              type="text"
                              required
                              value={pincode}
                              onChange={handlePincodeChange}
                              placeholder="6-digit Pincode"
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                            />
                          </div>
                        </div>

                        {/* Interactive Geolocation Pin Map */}
                        <div className="space-y-1 mt-2">
                          <label className="text-xs font-bold text-slate-505 dark:text-slate-400">Verify GPS Location Pin <span className="text-red-500">*</span></label>
                          <div className="h-40 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 z-0 shadow-inner">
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
                                eventHandlers={regEventHandlers}
                                position={[latitude || mapCenter.lat, longitude || mapCenter.lng]}
                                ref={regMarkerRef}
                                icon={customMarkerIcon}
                              />
                              <MapRecenter center={mapCenter} />
                            </MapContainer>
                          </div>
                          <p className="text-[9px] text-slate-400 italic">
                            💡 Drag the marker to pin your exact location. coordinates are mandatory.
                          </p>
                        </div>

                        {/* Step 2 Actions */}
                        <div className="flex space-x-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setRegStep(1)}
                            className="flex-1 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300 rounded-xl font-bold transition flex items-center justify-center space-x-1"
                          >
                            <span>Back</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRegStep(3)}
                            disabled={!houseNo || !street || pincode.length !== 6 || !latitude || !longitude}
                            className="flex-1 py-3 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-xl font-bold transition disabled:opacity-50 flex items-center justify-center space-x-1.5"
                          >
                            <span>Next: Security</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>

                      </div>
                    )}

                    {/* STEP 3: SECURITY, TERMS & CAPTCHA */}
                    {regStep === 3 && (
                      <div className="space-y-4">

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">Create Password</label>
                            <input
                              type="password"
                              required
                              value={password}
                              onChange={e => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-slate-600 dark:text-slate-400 font-bold">Confirm Password</label>
                            <input
                              type="password"
                              required
                              value={confirmPassword}
                              onChange={e => setConfirmPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full px-3 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-gov-purple"
                            />
                          </div>
                        </div>

                        {/* Real-time Password indicators */}
                        <div className="p-3.5 rounded-xl border bg-nature-cream/35 dark:bg-nature-moss/20 border-nature-cream-dark/30 dark:border-nature-moss-light/10 space-y-2 text-[10px]">
                          <p className="font-bold text-slate-500 uppercase tracking-wide">Password Requirements</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-semibold text-slate-500 dark:text-slate-400">

                            <div className="flex items-center space-x-1.5">
                              {passHasMinLength ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-1"></span>
                              )}
                              <span className={passHasMinLength ? 'text-green-600 dark:text-green-400 font-bold' : ''}>Min 8 Characters</span>
                            </div>

                            <div className="flex items-center space-x-1.5">
                              {passHasUppercase ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-1"></span>
                              )}
                              <span className={passHasUppercase ? 'text-green-600 dark:text-green-400 font-bold' : ''}>One Uppercase (A-Z)</span>
                            </div>

                            <div className="flex items-center space-x-1.5">
                              {passHasLowercase ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-1"></span>
                              )}
                              <span className={passHasLowercase ? 'text-green-600 dark:text-green-400 font-bold' : ''}>One Lowercase (a-z)</span>
                            </div>

                            <div className="flex items-center space-x-1.5">
                              {passHasNumber ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-1"></span>
                              )}
                              <span className={passHasNumber ? 'text-green-600 dark:text-green-400 font-bold' : ''}>One Number (0-9)</span>
                            </div>

                            <div className="flex items-center space-x-1.5">
                              {passHasSpecial ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-1"></span>
                              )}
                              <span className={passHasSpecial ? 'text-green-600 dark:text-green-400 font-bold' : ''}>One Special Character</span>
                            </div>

                            <div className="flex items-center space-x-1.5">
                              {passwordsMatch ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mx-1"></span>
                              )}
                              <span className={passwordsMatch ? 'text-green-600 dark:text-green-400 font-bold' : ''}>Passwords Match</span>
                            </div>

                          </div>
                        </div>

                        {/* reCAPTCHA Mockup */}
                        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between shadow-sm max-w-sm mx-auto">
                          <div className="flex items-center space-x-3">
                            <button
                              type="button"
                              onClick={handleCaptchaCheck}
                              className={`w-6 h-6 border-2 rounded flex items-center justify-center transition ${captchaChecked ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500' : 'border-slate-300 bg-white hover:border-slate-400'
                                }`}
                            >
                              {captchaLoading ? (
                                <Loader className="w-3.5 h-3.5 animate-spin text-gov-blue" />
                              ) : captchaChecked ? (
                                <Check className="w-4 h-4 text-emerald-500" />
                              ) : null}
                            </button>
                            <span className="text-slate-650 dark:text-slate-300 font-bold text-[11px]">I'm not a robot</span>
                          </div>
                          <div className="flex flex-col items-center select-none text-[8px] text-slate-450 font-bold leading-tight pr-1.5">
                            <span className="text-lg">🤖</span>
                            <span>reCAPTCHA</span>
                            <span>Privacy • Terms</span>
                          </div>
                        </div>

                        {/* Terms checkbox */}
                        <div className="flex items-start space-x-2 pt-1">
                          <input
                            type="checkbox"
                            required
                            id="terms-checkbox"
                            checked={termsAccepted}
                            onChange={e => setTermsAccepted(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-gov-purple focus:ring-gov-purple"
                          />
                          <label htmlFor="terms-checkbox" className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal font-bold">
                            I accept the official JanSamadhan Grievance Cell terms of service and consent to Aadhaar verification query policies.
                          </label>
                        </div>

                        {/* Step 3 Actions */}
                        <div className="flex space-x-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setRegStep(2)}
                            className="flex-1 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300 rounded-xl font-bold transition flex items-center justify-center space-x-1"
                          >
                            <span>Back</span>
                          </button>
                          <button
                            type="submit"
                            disabled={!isPasswordValid || !passwordsMatch || !termsAccepted || !captchaChecked}
                            className="flex-1 py-3 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-xl font-bold transition disabled:opacity-50 flex items-center justify-center space-x-1 shadow-lg shadow-indigo-500/20"
                          >
                            <span>Create Account</span>
                          </button>
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* ================= FORM FOOTER / SWITCHERS ================= */}
                {authMode === 'login' ? (
                  <div className="space-y-4">
                    {/* Submit button for login */}
                    <button
                      type="submit"
                      className="w-full py-3.5 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-500/25"
                    >
                      Confirm Sign In
                    </button>

                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => { setAuthMode('register'); setRegStep(1); setErrorMsg(''); }}
                        className="text-slate-450 hover:text-gov-purple font-semibold text-[10px]"
                      >
                        Don't have an account? Sign Up
                      </button>
                    </div>

                    {/* Hackathon Demo Account Shortcuts */}
                    <div className="border-t dark:border-slate-800 pt-4 mt-2">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">Hackathon Quick Login Shortcuts</p>
                      <div className="flex flex-wrap gap-2 text-[10px]">
                        <button
                          type="button"
                          onClick={() => fillTestCredentials('citizen')}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center space-x-1"
                        >
                          <User className="w-3 h-3 text-gov-blue" />
                          <span>Citizen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fillTestCredentials('officer')}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center space-x-1"
                        >
                          <User className="w-3 h-3 text-gov-orange" />
                          <span>Officer</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fillTestCredentials('cm')}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center space-x-1"
                        >
                          <ShieldCheck className="w-3 h-3 text-gov-purple" />
                          <span>CM Office</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center pt-2 border-t dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => { setAuthMode('login'); setErrorMsg(''); }}
                      className="text-slate-450 hover:text-gov-purple font-semibold text-[10px]"
                    >
                      Already registered? Sign In
                    </button>
                  </div>
                )}

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

const App = () => (
  <AppProvider>
    <MainAppLayout />
  </AppProvider>
);

export default App;
