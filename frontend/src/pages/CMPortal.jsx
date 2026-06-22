import React from 'react';
import { useApp } from '../context/AppContext';
import { Bar, Line } from 'react-chartjs-2';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, 
  BarElement, Title, Tooltip, Legend, PointElement, 
  LineElement, ArcElement 
} from 'chart.js';
import { 
  ShieldAlert, Sparkles, TrendingUp, AlertTriangle, 
  Download, FileSpreadsheet, MapPin, CheckCircle, 
  Clock, Award, HelpCircle 
} from 'lucide-react';

// Register ChartJS modules
ChartJS.register(
  CategoryScale, LinearScale, BarElement, PointElement, 
  LineElement, ArcElement, Title, Tooltip, Legend
);

export default function CMPortal() {
  const { stats, token, isSandbox, user } = useApp();

  const activeStats = stats || {
    total: 140,
    resolved: 112,
    pending: 25,
    escalated: 3,
    avgRating: 4.6,
    avgResolutionTime: 18.2,
    districts: [
      { name: "South Delhi", complaints: 40, resolved: 32, escalated: 1, resolutionRate: 80 },
      { name: "Central Delhi", complaints: 30, resolved: 27, escalated: 0, resolutionRate: 90 },
      { name: "South West Delhi", complaints: 25, resolved: 18, escalated: 2, resolutionRate: 72 }
    ],
    departments: [
      { name: "Roads & Infrastructure", total: 40, resolved: 32, escalated: 1, complianceRate: 80 },
      { name: "Delhi Jal Board (Water)", total: 35, resolved: 25, escalated: 2, complianceRate: 71 },
      { name: "Power & Electricity (BSES/NDPL)", total: 30, resolved: 28, escalated: 0, complianceRate: 93 },
      { name: "Municipal Sanitation & Waste", total: 35, resolved: 27, escalated: 0, complianceRate: 77 }
    ],
    trends: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      submissions: [45, 60, 85, 110, 130, 140],
      resolutions: [40, 50, 75, 95, 115, 112]
    },
    aiInsights: [
      { id: 1, title: "Predictive Forecasting Alert", type: "warning", message: "Predictive engine forecasts a 15% increase in Water Supply complaints in South West Delhi due to summer thermal loads next week." },
      { id: 2, title: "Hotspot Cluster Identified", type: "danger", message: "Sanitation clusters detected near Lajpat Nagar Block D. AI routes warning to the MCD Nodal Officer for trash accumulation." },
      { id: 3, title: "Citizen Sentiment Dip", type: "info", message: "Average sentiment polarity in Central Delhi dropped slightly (-0.15) reflecting temporary transport delays on DTC Route 413." }
    ]
  };

  // 1. Department Chart Data (Bar Chart)
  const barChartData = {
    labels: activeStats.departments.map(d => d.name.split(' ')[0]),
    datasets: [
      {
        label: 'Total Complaints',
        data: activeStats.departments.map(d => d.total),
        backgroundColor: 'rgba(45, 106, 79, 0.65)',
        borderColor: 'rgb(45, 106, 79)',
        borderWidth: 1.5,
        borderRadius: 8,
      },
      {
        label: 'Resolved',
        data: activeStats.departments.map(d => d.resolved),
        backgroundColor: 'rgba(0, 119, 182, 0.65)',
        borderColor: 'rgb(0, 119, 182)',
        borderWidth: 1.5,
        borderRadius: 8,
      }
    ]
  };

  // 2. Trend Line Chart Data
  const lineChartData = {
    labels: activeStats.trends.labels,
    datasets: [
      {
        label: 'Complaints Submitted',
        data: activeStats.trends.submissions,
        borderColor: 'rgb(217, 119, 6)',
        backgroundColor: 'rgba(217, 119, 6, 0.15)',
        tension: 0.35,
        fill: true,
        borderWidth: 2.5,
      },
      {
        label: 'Complaints Resolved',
        data: activeStats.trends.resolutions,
        borderColor: 'rgb(45, 106, 79)',
        backgroundColor: 'rgba(45, 106, 79, 0.05)',
        tension: 0.35,
        borderWidth: 2.5,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#64748b',
          font: { weight: 'bold', size: 10 }
        }
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#64748b' } },
      y: { grid: { borderDash: [5, 5] }, ticks: { color: '#64748b' } }
    }
  };

  // Trigger report downloads
  const handleExport = (format) => {
    if (isSandbox) {
      alert("Note: Exporter downloads are restricted in sandbox fallback mode. Run backend to download dynamic reports.");
      return;
    }
    const downloadUrl = `http://localhost:5000/api/reports/export?format=${format}&Authorization=Bearer ${token}`;
    window.open(downloadUrl, '_blank');
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
      
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center">
            Chief Minister's Executive Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Delhi State JanSamadhan AI Command Center. Accountability & routing diagnostics.</p>
        </div>
        
        {/* Export options */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => handleExport('pdf')}
            className="flex items-center space-x-1 px-4 py-2 border rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition text-slate-700 dark:text-slate-300"
          >
            <Download className="w-4 h-4 text-gov-purple" />
            <span>Executive PDF</span>
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="flex items-center space-x-1 px-4 py-2 border rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition text-slate-700 dark:text-slate-300"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Main KPI Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 text-center">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Statewide Grievances</p>
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{activeStats.total}</h2>
          <div className="text-[9px] font-bold text-slate-400 mt-1.5 flex items-center justify-center">
            <TrendingUp className="w-3.5 h-3.5 mr-0.5 text-gov-orange" />
            <span>+8% Growth Rate</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 text-center">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Resolved Cases</p>
          <h2 className="text-3xl font-extrabold text-green-600 dark:text-green-400 mt-1">{activeStats.resolved}</h2>
          <div className="text-[9px] font-bold text-green-700 dark:text-green-400 mt-1.5 flex items-center justify-center">
            <CheckCircle className="w-3.5 h-3.5 mr-0.5" />
            <span>{Math.round((activeStats.resolved / activeStats.total) * 100)}% Resolution Rate</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 text-center">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pending Active</p>
          <h2 className="text-3xl font-extrabold text-gov-orange mt-1">{activeStats.pending}</h2>
          <div className="text-[9px] font-bold text-slate-400 mt-1.5 flex items-center justify-center">
            <Clock className="w-3.5 h-3.5 mr-0.5" />
            <span>Avg {activeStats.avgResolutionTime} hr SLA</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 text-center font-bold">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Escalated (Breached SLA)</p>
          <h2 className="text-3xl font-extrabold text-red-500 mt-1">{activeStats.escalated}</h2>
          <div className="text-[9px] text-red-500 mt-1.5 flex items-center justify-center">
            <AlertTriangle className="w-3.5 h-3.5 mr-0.5" />
            <span>Escalated triggers active</span>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Chart 1: Department Efficiency */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 space-y-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">Department Performance</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Submitted vs. resolved complaints by department.</p>
          </div>
          <div className="h-64 relative">
            <Bar data={barChartData} options={chartOptions} />
          </div>
        </div>

        {/* Chart 2: Resolution Trends */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 space-y-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">Resolution Speed & Growth</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Grievance volume progression charts.</p>
          </div>
          <div className="h-64 relative">
            <Line data={lineChartData} options={chartOptions} />
          </div>
        </div>

      </div>

      {/* CM Bottom layout: District ranks on left, AI Insights on right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* District Rankings Leaderboard */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 space-y-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">Delhi District Performance</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">State rankings ordered by complaint densities.</p>
          </div>
          <div className="space-y-3 font-semibold text-xs max-h-[300px] overflow-y-auto pr-1">
            {activeStats.districts.map((dist, idx) => (
              <div key={idx} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border">
                <div className="flex items-center space-x-2.5">
                  <span className="text-[10px] text-slate-400 font-bold w-4">#{idx+1}</span>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200">{dist.name}</h4>
                    <p className="text-[9px] text-slate-400">{dist.complaints} complaints</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-0.5 text-[9px] rounded-full font-bold ${
                    dist.resolutionRate > 80 ? 'bg-green-100 text-green-700 dark:bg-green-950/30' : 'bg-red-100 text-red-700'
                  }`}>
                    {dist.resolutionRate}% Rate
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Insight Alerts Pane */}
        <div className="lg:col-span-2 glass-panel p-5 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center">
                <Sparkles className="w-4 h-4 mr-1 text-gov-purple animate-pulse" />
                AI Real-Time Insights Panel
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Automated reports compiled by natural language modules.</p>
            </div>
            <span className="text-[8px] font-bold text-gov-purple uppercase bg-gov-purple/10 border border-gov-purple/20 px-2 py-0.5 rounded animate-pulse">
              Active Alerts
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeStats.aiInsights.map((alert, idx) => (
              <div key={idx} className="p-4 rounded-xl border bg-nature-cream-light dark:bg-nature-moss/60 border-nature-cream-dark/50 dark:border-nature-moss-light/35 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-xs text-slate-800 dark:text-slate-100">{alert.title}</h4>
                  <span className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase ${
                    alert.type === 'danger' ? 'bg-red-100 text-red-700' :
                    alert.type === 'warning' ? 'bg-amber-100 text-amber-700' :
                    'bg-gov-blue/20 text-gov-blue'
                  }`}>
                    {alert.type}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">{alert.message}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
