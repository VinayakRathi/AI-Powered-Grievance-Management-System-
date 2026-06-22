import React from 'react';
import { useApp } from '../context/AppContext';
import DelhiMap from '../components/DelhiMap';
import Hero from '../components/Hero';
import { PlusCircle, Search, UserPlus, LogIn, ShieldAlert, BarChart3, Activity, Clock, Smile, ShieldCheck, Cpu, GitFork, AlertOctagon, Newspaper, CheckCircle2 } from 'lucide-react';
import StatsSection from '../components/StatsSection';
import QuickActions from '../components/QuickActions';
import FeaturesSection from '../components/FeaturesSection';

export default function Home({ onOpenAuth, onTrackScroll }) {
  const { stats, news, departments, t } = useApp();

  const handleAction = (type) => {
    if (type === 'post') onOpenAuth('login', 'citizen');
    else if (type === 'track') onTrackScroll();
    else if (type === 'register') onOpenAuth('register', 'citizen');
    else if (type === 'citizen_login') onOpenAuth('login', 'citizen');
    else if (type === 'officer_login') onOpenAuth('login', 'officer');
    else if (type === 'emergency') onOpenAuth('login', 'citizen');
  };

  const activeStats = stats || {
    total: 140,
    resolved: 112,
    pending: 25,
    escalated: 3,
    avgRating: 4.6,
    avgResolutionTime: 18.2
  };

  const statCards = [
    { title: t('total_complaints'), value: activeStats.total, icon: <Activity className="w-5 h-5" />, color: "from-emerald-600 to-gov-purple" },
    { title: t('resolved_complaints'), value: activeStats.resolved, icon: <CheckCircle2 className="w-5 h-5" />, color: "from-teal-500 to-emerald-600" },
    { title: t('pending_complaints'), value: activeStats.pending, icon: <Clock className="w-5 h-5" />, color: "from-amber-500 to-gov-orange" },
    { title: t('avg_resolution'), value: `${activeStats.avgResolutionTime} hrs`, icon: <Clock className="w-5 h-5" />, color: "from-sky-500 to-gov-blue" },
    { title: t('satisfaction'), value: `${activeStats.avgRating} / 5`, icon: <Smile className="w-5 h-5" />, color: "from-emerald-500 to-sky-500" }
  ];

  const quickActions = [
    { title: t('post_grievance'), desc: "Submit local issues for AI routing", icon: <PlusCircle className="w-6 h-6" />, type: "post", color: "border-gov-purple/20 text-gov-purple bg-gov-purple/5 hover:bg-gov-purple/10" },
    { title: t('track_grievance'), desc: "Verify status with reference ID", icon: <Search className="w-6 h-6" />, type: "track", color: "border-gov-blue/20 text-gov-blue bg-gov-blue/5 hover:bg-gov-blue/10" },
    { title: t('register'), desc: "Sign up to register as citizen", icon: <UserPlus className="w-6 h-6" />, type: "register", color: "border-gov-purple/20 text-gov-purple bg-gov-purple/5 hover:bg-gov-purple/10" },
    { title: t('login_citizen'), desc: "Log in as registered citizen", icon: <LogIn className="w-6 h-6" />, type: "citizen_login", color: "border-gov-purple/20 text-gov-purple bg-gov-purple/5 hover:bg-gov-purple/10" },
    { title: t('login_officer'), desc: "Authorized department officers", icon: <LogIn className="w-6 h-6" />, type: "officer_login", color: "border-gov-orange/20 text-gov-orange bg-gov-orange/5 hover:bg-gov-orange/10" },
    { title: t('emergency_escalate'), desc: "Report hazardous circumstances", icon: <ShieldAlert className="w-6 h-6" />, type: "emergency", color: "border-red-500/20 text-red-600 bg-red-50/10 hover:bg-red-500/10" }
  ];

  const aiFeatures = [
    { title: "NLP Classification", desc: "Instantly routes grievances to corresponding departments based on text heuristics.", icon: <Cpu className="w-6 h-6 text-gov-purple" /> },
    { title: "Priority Estimation", desc: "Urgency evaluation using danger phrase detection parameters.", icon: <AlertOctagon className="w-6 h-6 text-gov-orange" /> },
    { title: "Duplicate Detection", desc: "Filters multiple complaints filed for single local hotspots.", icon: <ShieldCheck className="w-6 h-6 text-gov-purple" /> },
    { title: "Predictive Analytics", desc: "Forecasts complaints spikes inside districts utilizing seasonal trend logs.", icon: <BarChart3 className="w-6 h-6 text-gov-blue" /> },
    { title: "Smart Routing Engine", desc: "Dynamic SLA and workflow allocations.", icon: <GitFork className="w-6 h-6 text-gov-blue" /> }
  ];

  return (
    <div className="container py-5">
      <Hero onOpenAuth={handleAction} />

      <div className="space-y-4">
        
        <QuickActions quickActions={quickActions} onAction={handleAction} />

        <StatsSection statCards={statCards} />

        <section className="row g-4">
          <div className="col-lg-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
              <span className="w-1.5 h-6 bg-gov-purple rounded-full"></span>
              <span>{t('heatmap_title')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">{t('heatmap_desc')}</p>
            <div className="h-[420px] rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-800">
              <DelhiMap />
            </div>
          </div>

          <div className="col-lg-4">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
              <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>
              <span>District Rankings</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">Performance sorted by resolution speed.</p>
            
            <div className="glass-panel rounded-2xl p-4 border border-slate-200/50 dark:border-slate-800/80 h-[420px] overflow-y-auto space-y-2">
              {(activeStats.districts || []).map((dist, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-white/60 dark:bg-slate-900/40 border border-slate-200/30 dark:border-slate-800/40 hover:border-gov-purple/20 transition">
                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-bold text-slate-400 w-4">#{idx + 1}</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{dist.name}</h4>
                      <p className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">{dist.complaints} total issues</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      dist.resolutionRate > 80 
                        ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300' 
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                    }`}>
                      {dist.resolutionRate}% Rate
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
            <span className="w-1.5 h-6 bg-gov-orange rounded-full"></span>
            <span>{t('categories')}</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {departments.map((dept, idx) => (
              <div key={idx} className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 hover:border-gov-purple/35 transition cursor-pointer flex flex-col justify-between h-32 hover:scale-[1.01]">
                <div className="p-2 w-fit rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-gov-purple font-extrabold text-sm">
                  {dept.code}
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-slate-800 dark:text-slate-100">{dept.name}</h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">{dept.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <FeaturesSection aiFeatures={aiFeatures} />
        </section>

        {/* 7. Announcements Feed */}
        <section className="space-y-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
            <span className="w-1.5 h-6 bg-gov-blue rounded-full"></span>
            <span>{t('news_announcements')}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {news.map((item, idx) => (
              <div key={idx} className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 flex space-x-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/20 text-gov-blue rounded-xl h-fit">
                  <Newspaper className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[8px] font-extrabold px-1.5 py-0.5 uppercase bg-blue-100 text-gov-blue dark:bg-blue-950/40 dark:text-blue-300 rounded">
                    {item.type}
                  </span>
                  <h4 className="font-extrabold text-xs text-slate-800 dark:text-slate-100 mt-1.5">{item.title}</h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{item.content}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
}
