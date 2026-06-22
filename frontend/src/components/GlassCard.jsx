import React from 'react';
import { cn } from '../utils/cn'; // simple helper we can make

export default function GlassCard({ children, className, ...props }) {
  return (
    <div
      className={cn(
        "glass-panel rounded-2xl p-6 transition-all duration-200 hover:shadow-xl hover:shadow-indigo-500/5",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
