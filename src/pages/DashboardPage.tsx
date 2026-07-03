import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';
import { 
  FileText, CheckCircle, Clock, AlertTriangle, FileEdit, Trash2, 
  Plus, Eye, Download, Users, TrendingUp, ShieldAlert, ArrowRight, Loader2, RefreshCw
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, addToast } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [recentSubs, setRecentSubs] = useState<any[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [dashRes, subRes] = await Promise.all([
        axios.get('/api/dashboard'),
        axios.get('/api/submissions')
      ]);
      setData(dashRes.data);
      setRecentSubs(subRes.data.slice(0, 5)); // show top 5
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      addToast('Error fetching dashboard statistics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleDeleteDraft = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this draft? This action cannot be undone.')) return;
    try {
      await axios.delete(`/api/submissions/${id}`);
      addToast('Draft deleted successfully.', 'success');
      fetchDashboardData();
    } catch (err) {
      addToast('Failed to delete draft.', 'error');
    }
  };

  if (loading || !data) {
    return (
      <div id="loading-skeletons" className="flex-1 flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-4" />
        <p className="text-slate-400 text-sm">Synchronizing dashboard statistics...</p>
      </div>
    );
  }

  // Color constants for charts
  const COLORS = ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#ef4444', '#6366f1'];

  const { stats, monthlyData, statusDistribution, categoryDistribution, systemStats, recentLogs } = data;

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Enterprise Overview</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm mt-1">
            Welcome back, <span className="font-semibold text-indigo-500">{user?.first_name} {user?.last_name}</span>. Here's your portal snapshot.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchDashboardData}
            className="p-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-xl hover:scale-105 transition-all"
            title="Refresh statistics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          
          {user?.role === 'user' && (
            <Link 
              to="/submissions/new" 
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 hover:scale-105 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Create Submission
            </Link>
          )}
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-4 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Total Submissions</p>
          <div className="flex items-end justify-between">
            <span className="text-2xl md:text-3xl font-bold">{stats.total}</span>
            <span className="text-indigo-500 text-[10px] bg-indigo-500/10 px-2 py-0.5 rounded-full font-semibold">Volume</span>
          </div>
        </div>

        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-4 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Pending Review</p>
          <div className="flex items-end justify-between">
            <span className="text-2xl md:text-3xl font-bold text-amber-500">{stats.pending}</span>
            <span className="text-amber-500 text-[10px] bg-amber-500/10 px-2 py-0.5 rounded-full font-semibold">Active</span>
          </div>
        </div>

        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-4 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Approved Documents</p>
          <div className="flex items-end justify-between">
            <span className="text-2xl md:text-3xl font-bold text-green-500">{stats.approved}</span>
            <span className="text-green-500 text-[10px] bg-green-500/10 px-2 py-0.5 rounded-full font-semibold">Passed</span>
          </div>
        </div>

        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-4 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Returned / Drafts</p>
          <div className="flex items-end justify-between">
            <span className="text-2xl md:text-3xl font-bold text-blue-500">{stats.drafts + stats.returned}</span>
            <span className="text-blue-500 text-[10px] bg-blue-500/10 px-2 py-0.5 rounded-full font-semibold">Pending</span>
          </div>
        </div>

        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-4 rounded-2xl backdrop-blur-md shadow-sm col-span-2 lg:col-span-1">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Rejections</p>
          <div className="flex items-end justify-between">
            <span className="text-2xl md:text-3xl font-bold text-red-500">{stats.rejected}</span>
            <span className="text-red-500 text-[10px] bg-red-500/10 px-2 py-0.5 rounded-full font-semibold">Denied</span>
          </div>
        </div>
      </div>

      {/* Admin Quick System Overview */}
      {user?.role === 'admin' && systemStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 p-5 rounded-2xl">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-indigo-300">Total Users Registered</p>
            <p className="text-xl md:text-2xl font-bold">{systemStats.totalUsers}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-indigo-300">Active Reviewers</p>
            <p className="text-xl md:text-2xl font-bold text-purple-400">{systemStats.reviewerUsers}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-indigo-300">Standard Submitters</p>
            <p className="text-xl md:text-2xl font-bold text-blue-400">{systemStats.regularUsers}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-indigo-300">Active Administrators</p>
            <p className="text-xl md:text-2xl font-bold text-indigo-400">{systemStats.adminUsers}</p>
          </div>
        </div>
      )}

      {/* Recharts Graphical Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Monthly Submissions Area Chart */}
        <div className="lg:col-span-2 bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col h-80">
          <h3 className="font-semibold text-sm mb-4">Submission Submission Velocity</h3>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff' 
                  }} 
                />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col h-80">
          <h3 className="font-semibold text-sm mb-4">Status Distribution</h3>
          {statusDistribution.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
              No active submissions
            </div>
          ) : (
            <div className="flex-1 w-full text-xs flex flex-col justify-center">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {statusDistribution.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                        borderColor: 'rgba(255,255,255,0.1)', 
                        borderRadius: '12px',
                        color: '#fff' 
                      }} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              {/* Legends list */}
              <div className="grid grid-cols-3 gap-1.5 text-[10px] mt-2">
                {statusDistribution.map((entry: any, index: number) => (
                  <div key={entry.name} className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                    <span className="truncate text-slate-500 dark:text-slate-400">{entry.name} ({entry.value})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Two Column Grid: Recents Table and Audit Logs */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recents Submissions Table */}
        <div className="xl:col-span-2 bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 rounded-2xl backdrop-blur-md overflow-hidden shadow-sm flex flex-col">
          <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
            <h3 className="font-semibold text-sm">Your Recent Submissions</h3>
            <Link to="/submissions" className="text-xs text-indigo-500 hover:underline flex items-center gap-1 font-medium">
              View All Submissions <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="w-full">
            {recentSubs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No active submissions found. Start by creating a submission.
              </div>
            ) : (
              <>
                {/* Desktop View Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="text-[10px] uppercase text-slate-500 dark:text-slate-400 font-bold tracking-wider border-b border-slate-200/60 dark:border-white/5 bg-slate-100/50 dark:bg-white/2">
                        <th className="px-5 py-3">Submission ID</th>
                        <th className="px-5 py-3">Title</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Priority</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
                      {recentSubs.map((sub: any) => {
                        const isDraft = sub.status === 'Draft';
                        return (
                          <tr key={sub.id} className="hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                            <td className="px-5 py-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                              {sub.submission_number}
                            </td>
                            <td className="px-5 py-4 font-medium truncate max-w-[150px]">{sub.title}</td>
                            <td className="px-5 py-4 text-slate-500 dark:text-slate-400">{sub.category}</td>
                            <td className="px-5 py-4">
                              <span className={`capitalize px-2 py-0.5 rounded text-[10px] font-semibold border
                                ${sub.priority === 'critical' ? 'bg-red-500/10 text-red-500 border-red-500/20 animate-pulse' :
                                  sub.priority === 'high' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                                  sub.priority === 'medium' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' :
                                  'bg-slate-500/10 text-slate-500 border-slate-500/10'
                                }`}
                              >
                                {sub.priority}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border
                                ${sub.status === 'Approved' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                  sub.status === 'Rejected' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                  sub.status === 'Under Review' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                                  sub.status === 'Returned for Correction' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' :
                                  sub.status === 'Draft' ? 'bg-slate-500/10 text-slate-500 border-slate-500/20' :
                                  'bg-blue-500/10 text-blue-500 border-blue-500/20'
                                }`}
                              >
                                {sub.status}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => navigate(`/submissions/${sub.id}`)}
                                  className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                                  title="View details"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {isDraft && user?.role === 'user' && (
                                  <>
                                    <button 
                                      onClick={() => navigate(`/submissions/${sub.id}/edit`)}
                                      className="p-1 text-indigo-500 hover:text-indigo-600 transition-colors"
                                      title="Edit draft"
                                    >
                                      <FileEdit className="w-4 h-4" />
                                    </button>
                                    <button 
                                      onClick={() => handleDeleteDraft(sub.id)}
                                      className="p-1 text-red-500 hover:text-red-600 transition-colors"
                                      title="Delete draft"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Cards */}
                <div className="md:hidden flex flex-col divide-y divide-slate-100 dark:divide-white/5">
                  {recentSubs.map((sub: any) => {
                    const isDraft = sub.status === 'Draft';
                    return (
                      <div key={sub.id} className="p-4 flex flex-col gap-2 hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-xs text-indigo-600 dark:text-indigo-400">
                            {sub.submission_number}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border
                            ${sub.status === 'Approved' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                              sub.status === 'Rejected' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                              sub.status === 'Under Review' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                              sub.status === 'Returned for Correction' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' :
                              sub.status === 'Draft' ? 'bg-slate-500/10 text-slate-500 border-slate-500/20' :
                              'bg-blue-500/10 text-blue-500 border-blue-500/20'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>
                        
                        <h4 className="font-medium text-slate-800 dark:text-slate-100 text-xs truncate">{sub.title}</h4>
                        
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{sub.category}</span>
                          <span className={`capitalize px-2 py-0.5 rounded text-[10px] font-semibold border
                            ${sub.priority === 'critical' ? 'bg-red-500/10 text-red-500 border-red-500/20 animate-pulse' :
                              sub.priority === 'high' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                              sub.priority === 'medium' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' :
                              'bg-slate-500/10 text-slate-500 border-slate-500/10'
                            }`}
                          >
                            {sub.priority}
                          </span>
                        </div>

                        <div className="flex justify-end items-center gap-3 pt-1">
                          <button 
                            onClick={() => navigate(`/submissions/${sub.id}`)}
                            className="flex items-center gap-1 py-1 px-2.5 text-[11px] border border-slate-200 dark:border-white/10 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                          {isDraft && user?.role === 'user' && (
                            <>
                              <button 
                                onClick={() => navigate(`/submissions/${sub.id}/edit`)}
                                className="flex items-center gap-1 py-1 px-2.5 text-[11px] border border-indigo-500/20 rounded-lg hover:bg-indigo-500/5 text-indigo-500 transition-all"
                              >
                                <FileEdit className="w-3.5 h-3.5" /> Edit
                              </button>
                              <button 
                                onClick={() => handleDeleteDraft(sub.id)}
                                className="flex items-center gap-1 py-1 px-2.5 text-[11px] border border-red-500/20 rounded-lg hover:bg-red-500/5 text-red-500 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Audit Trail Panel */}
        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col shadow-sm max-h-[350px]">
          <h3 className="font-semibold text-sm mb-4">Secured Activity Log</h3>
          <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1 text-xs">
            {recentLogs.map((log: any) => (
              <div key={log.id} className="flex flex-col gap-1 pb-2 border-b border-slate-200/50 dark:border-white/5 last:border-0">
                <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
                  <span className="truncate max-w-[150px] font-semibold text-indigo-500">{log.user_email}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="text-slate-700 dark:text-slate-200 text-xs font-medium">{log.action}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;
