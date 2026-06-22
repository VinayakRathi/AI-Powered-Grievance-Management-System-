import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  CheckCircle, Clock, AlertOctagon, UserCheck, 
  Filter, Eye, CheckSquare, FileEdit, Award, Archive, 
  MapPin, ShieldAlert, FileText, Send, Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function OfficerPortal() {
  const { complaints, updateComplaintStatus, refreshData, user } = useApp();

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  
  // Status Update state
  const [newStatus, setNewStatus] = useState('in_progress');
  const [remarks, setRemarks] = useState('');
  const [proofUrl, setProofUrl] = useState('');

  // Queue Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    const res = await updateComplaintStatus(selectedComplaint.id, newStatus, remarks, proofUrl);
    if (res.success) {
      setShowStatusModal(false);
      setSelectedComplaint(null);
      setRemarks('');
      setProofUrl('');
      refreshData();
    }
  };

  // Compile Officer metrics
  const assignedComplaints = complaints; // Already scoped to officer's department in Context
  const totalAssigned = assignedComplaints.length;
  const resolvedCount = assignedComplaints.filter(c => c.status === 'resolved').length;
  const inProgressCount = assignedComplaints.filter(c => c.status === 'in_progress').length;
  const escalatedCount = assignedComplaints.filter(c => c.status === 'escalated').length;
  
  const complianceRate = totalAssigned > 0 
    ? Math.round(((resolvedCount) / totalAssigned) * 100) 
    : 100;

  // Filter complaints
  const filteredComplaints = assignedComplaints.filter(c => {
    const matchStatus = filterStatus ? c.status === filterStatus : true;
    const matchPrio = filterPriority ? c.priority === filterPriority : true;
    return matchStatus && matchPrio;
  });

  // Helper to check SLA remaining hours
  const getSLARemaining = (c) => {
    if (c.status === 'resolved') return { label: 'SLA MET', color: 'text-green-600 bg-green-100 dark:bg-green-950/40 dark:text-green-300' };
    const diff = new Date(c.sla_expiration) - new Date();
    if (diff < 0) return { label: 'SLA BREACHED', color: 'text-red-500 bg-red-100 dark:bg-red-950/40 dark:text-red-300 font-bold' };
    const hours = Math.round(diff / (1000 * 60 * 60));
    return { label: `${hours} hours remaining`, color: 'text-amber-600 bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300' };
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Officer Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center">
            {user?.department_name || 'Department Officer'} Queue
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Authorized queue manager. Manage status, SLAs, and write resolution reviews.</p>
        </div>
        <div className="flex items-center space-x-2 bg-gov-purple/10 dark:bg-gov-purple/20 border border-gov-purple/20 p-2.5 rounded-xl text-xs font-bold text-gov-purple">
          <Award className="w-4 h-4 animate-bounce" />
          <span>Department Performance Rate: {complianceRate}%</span>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Assigned Issues</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{totalAssigned}</h3>
            </div>
            <span className="p-2 rounded-lg bg-gov-purple/10 dark:bg-gov-purple/20 text-gov-purple"><CheckSquare className="w-4 h-4" /></span>
          </div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Resolved Cases</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{resolvedCount}</h3>
            </div>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300"><CheckCircle className="w-4 h-4" /></span>
          </div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">In Progress</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{inProgressCount}</h3>
            </div>
            <span className="p-2 rounded-lg bg-gov-blue/10 dark:bg-gov-blue/20 text-gov-blue"><Clock className="w-4 h-4" /></span>
          </div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-nature-cream-dark dark:border-nature-moss-light/40">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">SLA Breaches</p>
              <h3 className="text-2xl font-extrabold text-red-500 mt-1">{escalatedCount}</h3>
            </div>
            <span className="p-2 rounded-lg bg-red-50 dark:bg-red-950/20 text-red-600"><AlertOctagon className="w-4 h-4" /></span>
          </div>
        </div>
      </div>

      {/* Main Grid: Queue and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Queue List */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Filters Bar */}
          <div className="glass-panel p-4 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <Filter className="w-4 h-4" />
              <span>Queue Filters</span>
            </div>
            <div className="flex items-center space-x-2">
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 text-[11px] font-bold rounded-lg border focus:outline-none bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
              >
                <option value="">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="escalated">Escalated</option>
              </select>

              <select
                value={filterPriority}
                onChange={e => setFilterPriority(e.target.value)}
                className="px-3 py-1.5 text-[11px] font-bold rounded-lg border focus:outline-none bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
              >
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          {/* Queue Cards */}
          <div className="space-y-4">
            {filteredComplaints.length > 0 ? (
              filteredComplaints.map(c => {
                const sla = getSLARemaining(c);
                return (
                  <motion.div
                    whileHover={{ scale: 1.002 }}
                    key={c.id}
                    onClick={() => setSelectedComplaint(c)}
                    className={`glass-panel p-5 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-4 ${
                      selectedComplaint?.id === c.id 
                        ? 'border-gov-purple ring-2 ring-indigo-500/20 shadow-md' 
                        : 'border-slate-200/50 dark:border-slate-800/80'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-gov-purple">#JS-{c.id}</span>
                          <span className={`px-2 py-0.5 rounded text-[8px] uppercase font-extrabold ${sla.color}`}>
                            {sla.label}
                          </span>
                        </div>
                        <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 mt-1">{c.title}</h4>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold ${
                        c.priority === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' :
                        c.priority === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {c.priority}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{c.description}</p>
                    
                    <div className="flex justify-between items-center text-[10px] font-bold border-t pt-3 dark:border-slate-800">
                      <div className="flex items-center text-slate-400">
                        <MapPin className="w-3.5 h-3.5 mr-1" />
                        <span>{c.district}</span>
                      </div>
                      <span className="text-slate-400">{new Date(c.created_at).toLocaleDateString()}</span>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-16 text-slate-400 font-bold glass-panel border border-dashed rounded-2xl">
                No complaints fit these filter configurations.
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Detailed Details Pane */}
        <div className="space-y-4">
          <AnimatePresence mode="wait">
            {selectedComplaint ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="glass-panel p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 space-y-6"
              >
                <div className="flex justify-between items-start border-b pb-3 dark:border-slate-800">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">Grievance Overview</h3>
                    <p className="text-[10px] text-gov-purple font-bold">#JS-{selectedComplaint.id}</p>
                  </div>
                  <button
                    onClick={() => { setShowStatusModal(true); setNewStatus(selectedComplaint.status === 'submitted' || selectedComplaint.status === 'assigned' ? 'in_progress' : 'resolved'); }}
                    className="px-3.5 py-1.5 rounded-lg bg-gov-purple hover:bg-gov-purple-dark text-white text-[10px] font-bold shadow flex items-center space-x-1"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>Action Taken</span>
                  </button>
                </div>

                <div className="space-y-4 text-xs font-semibold">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Subject</p>
                    <p className="text-slate-800 dark:text-slate-200 font-bold mt-0.5">{selectedComplaint.title}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Description</p>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-0.5 whitespace-pre-wrap">{selectedComplaint.description}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Location details</p>
                    <p className="text-slate-800 dark:text-slate-200 mt-0.5 flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-gov-orange" />
                      {selectedComplaint.location}, {selectedComplaint.district}
                    </p>
                  </div>
                  
                  {/* Citizen Contact */}
                  <div className="border-t pt-4 dark:border-slate-800">
                    <p className="text-[10px] uppercase font-bold text-slate-400 mb-2">Lodging Citizen</p>
                    <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl space-y-1">
                      <p className="font-bold text-slate-700 dark:text-slate-200">{selectedComplaint.citizen_name || 'Vinayak Rathi'}</p>
                      <p className="text-[10px] text-slate-500">Phone: {selectedComplaint.citizen_phone || '9999999999'}</p>
                      <p className="text-[10px] text-slate-500">Email: {selectedComplaint.citizen_email || 'citizen@gmail.com'}</p>
                    </div>
                  </div>

                  {/* Duplicate Details */}
                  {selectedComplaint.is_duplicate === 1 && (
                    <div className="p-3.5 rounded-xl border border-red-200 bg-red-50/40 dark:border-red-950/40 dark:bg-red-950/20 flex items-start space-x-2.5">
                      <ShieldAlert className="w-4 h-4 text-red-500 mt-0.5" />
                      <div>
                        <p className="font-bold text-red-800 dark:text-red-300">Duplicate Grievance</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Linked to parent complaint ID JS-{selectedComplaint.duplicate_of_id}. Direct resolution sync active.</p>
                      </div>
                    </div>
                  )}

                  {/* Resolution Proof */}
                  {selectedComplaint.status === 'resolved' && (
                    <div className="border-t pt-4 dark:border-slate-800 space-y-1.5">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Resolution Status</p>
                      <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-xl">
                        <p className="font-bold text-green-800 dark:text-green-300">Case Resolved</p>
                        <p className="text-[10px] text-slate-500 mt-1 leading-normal">Resolution comments: Case update logged with successful repairs.</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className="text-center py-20 text-slate-400 font-bold glass-panel border border-slate-200/50 dark:border-slate-800/80 rounded-2xl">
                Select a grievance card to inspect details and initiate resolution actions.
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Action Dialog Modal */}
      <AnimatePresence>
        {showStatusModal && selectedComplaint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="p-5 bg-gradient-to-r from-gov-purple to-gov-blue text-white flex items-center justify-between">
                <h3 className="font-extrabold text-sm">Action Taken Form - #JS-{selectedComplaint.id}</h3>
                <button
                  onClick={() => setShowStatusModal(false)}
                  className="p-1 hover:bg-white/10 rounded transition"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleStatusUpdate} className="p-5 space-y-4 text-xs font-semibold">
                <div className="space-y-1">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Progress Action</label>
                  <select
                    value={newStatus}
                    onChange={e => setNewStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border focus:outline-none bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="in_progress">In Progress (Dispatch Team)</option>
                    <option value="resolved">Mark Resolved (Fix Finished)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Action Taken Details / Remarks</label>
                  <textarea
                    required
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="Provide official remarks explaining actions completed..."
                    rows="4"
                    className="w-full p-3.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Upload Resolution Proof Link</label>
                  <input
                    type="text"
                    value={proofUrl}
                    onChange={e => setProofUrl(e.target.value)}
                    placeholder="URL to resolution proof photograph"
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-slate-950 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end space-x-3.5 pt-3 border-t dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowStatusModal(false)}
                    className="px-4.5 py-2 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-gov-purple hover:bg-gov-purple-dark text-white rounded-lg transition"
                  >
                    Submit Updates
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
