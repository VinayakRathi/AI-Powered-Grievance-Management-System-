import React from 'react';
import { motion } from 'framer-motion';

export default function StatsSection({ statCards }) {
  return (
    <section id="stats-section" className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
          <span className="w-1.5 h-6 bg-gov-blue rounded-full"></span>
          <span>{/* Assuming translation function t is globally available */}Live Metrics</span>
        </h2>
        <span className="px-2.5 py-0.5 text-[9px] font-bold text-gov-purple bg-gov-purple/10 dark:text-gov-purple-light dark:bg-gov-purple/20 rounded border border-gov-purple/20 flex items-center space-x-1">
          <span className="w-1.5 h-1.5 rounded-full bg-gov-purple animate-ping"></span>
          <span>REALTIME SYNC</span>
        </span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card, idx) => (
          <div key={idx} className="glass-panel rounded-3xl p-5 border border-nature-cream-dark/40 dark:border-nature-moss-light/45 flex flex-col justify-between h-28 relative overflow-hidden group shadow-sm">
            <div className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl ${card.color} opacity-5 rounded-bl-full transition-transform duration-300 group-hover:scale-110`}></div>
            <div className="p-2 rounded-lg bg-nature-cream-light dark:bg-nature-moss w-fit text-gov-purple">
              {card.icon}
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">{card.title}</p>
              <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{card.value}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
