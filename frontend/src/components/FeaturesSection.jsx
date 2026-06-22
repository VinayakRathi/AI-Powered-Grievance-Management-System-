import React from "react";

export default function FeaturesSection({ aiFeatures }) {
  return (
    <section className="space-y-6">
      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
        <span className="w-1.5 h-6 bg-gov-purple rounded-full"></span>
        <span>AI‑Powered Features</span>
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {aiFeatures.map((f, i) => (
          <div
            key={i}
            className="glass-panel rounded-2xl p-4 border border-slate-200/50 dark:border-slate-800/80 hover:border-gov-purple/20 transition"
          >
            <div className="flex items-center space-x-2">
              <div className="text-gov-purple">{f.icon}</div>
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">
                {f.title}
              </h3>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
