import React from 'react';

/**
 * Reusable card component for selecting a user role in the authentication modal.
 * It displays an icon, a title and supports a hover animation.
 *
 * Props:
 * - title: string – displayed role name (e.g., "Citizen").
 * - icon: ReactNode – an icon component from lucide-react.
 * - onSelect: () => void – click handler invoked when the card is chosen.
 */
export default function RoleCard({ title, icon, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group w-full p-4 rounded-xl bg-white/20 dark:bg-slate-800/30 backdrop-blur-md border border-white/10 hover:border-gov-purple transition-shadow shadow-sm hover:shadow-lg hover:bg-white/30 dark:hover:bg-slate-700/30"
    >
      <div className="flex flex-col items-center space-y-2">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white/30 dark:bg-slate-700/50 group-hover:bg-gov-purple/20 transition-colors">
          {icon}
        </div>
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 group-hover:text-gov-purple transition-colors">
          {title}
        </span>
      </div>
    </button>
  );
}
