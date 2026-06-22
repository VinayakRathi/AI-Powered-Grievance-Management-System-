import React from 'react';
import { useApp } from '../context/AppContext';
import { motion } from 'framer-motion';
import './Hero.css';
import heroBg from '../images/hero-bg.jpg';
export default function Hero({ onOpenAuth }) {
  const { t } = useApp();

  const handleAction = (type) => {
    if (type === 'post') onOpenAuth('login', 'citizen');
    else if (type === 'track') onOpenAuth('login', 'citizen'); // could scroll to stats
    else if (type === 'register') onOpenAuth('register', 'citizen');
  };

  return (
    <section
      className="relative min-h-screen flex items-center justify-center"
      style={{
        backgroundImage: `url(${heroBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      <div className="absolute inset-0 bg-black/55"></div>
      <div className="relative z-10 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl md:text-7xl font-bold text-white mb-4"
          data-aos="fade-up"
        >
          AI-Powered Grievance Management System for Delhi
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xl md:text-4xl text-white max-w-6xl mx-auto"
          data-aos="fade-up"
          data-aos-delay="200"
        >
          Empowering citizens with intelligent, fast, and transparent grievance resolution.
        </motion.p>
        <motion.div
          className="d-grid gap-3 d-sm-flex justify-content-center mt-4"
          data-aos="fade-up"
          data-aos-delay="400"
        >
          <button className="btn btn-gradient btn-lg glow-blue" onClick={() => handleAction('post')}>Post Grievance</button>
          <button className="btn btn-outline-light btn-lg glow-blue" onClick={() => handleAction('track')}>Track Complaint</button>
          <button className="btn btn-gradient btn-lg glow-blue" onClick={() => handleAction('register')}>Register Now</button>
        </motion.div>
      </div>
    </section>
  );
}
