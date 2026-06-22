import React from 'react';
import { motion } from 'framer-motion';

export default function QuickActions({ quickActions, onAction }) {
  return (
    <section id="quick-actions" className="space-y-6">
      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
        <span className="w-1.5 h-6 bg-gov-purple rounded-full"></span>
        <span>Quick Action Desk</span>
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        {quickActions.map((action, idx) => (
          <motion.div
            whileHover={{ y: -4 }}
            key={idx}
            onClick={() => onAction(action.type)}
            className={`p-5 rounded-2xl border cursor-pointer transition flex flex-col justify-between h-36 shadow-sm hover:shadow-md ${action.color}`}
          >
            <div className="p-2 w-fit rounded-xl bg-white dark:bg-nature-moss-light shadow-sm">
              {action.icon}
            </div>
            <div>
              <h4 className="font-extrabold text-xs text-slate-800 dark:text-slate-200">{action.title}</h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{action.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
