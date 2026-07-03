import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  BarChart3, Calendar, Download, RefreshCw, Loader2, ShieldAlert, FileText, CheckCircle, Clock 
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { addToast } = useAuth();
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const fetchReportsData = async () => {
    try {
      setLoading(true);
      const [repRes, dashRes] = await Promise.all([
        axios.get('/api/reports'),
        axios.get('/api/dashboard')
      ]);
      setData(repRes.data);
      setAuditLogs(dashRes.data.recentLogs || []);
    } catch (err) {
      addToast('Failed to load compliance reports.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-4" />
        <p className="text-slate-400 text-xs">Computing auditing parameters and logs...</p>
      </div>
    );
  }

  const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#3b82f6'];

  const { metrics, categoryBreakdown, departmentBreakdown, summary } = data;

  // Convert objects to Recharts-friendly arrays
  const categoryChartData = Object.keys(categoryBreakdown).map(cat => ({
    name: cat,
    value: categoryBreakdown[cat]
  }));

  const departmentChartData = Object.keys(departmentBreakdown).map(dept => ({
    name: dept,
    value: departmentBreakdown[dept]
  }));

  // CSV download for all audits
  const handleExportAudits = () => {
    if (auditLogs.length === 0) {
      addToast('No logs to export.', 'info');
      return;
    }

    const headers = ['Log ID', 'Email Address', 'Action Taken', 'Timestamp'];
    const rows = auditLogs.map(l => [
      l.id,
      l.user_email,
      `"${l.action.replace(/"/g, '""')}"`,
      new Date(l.timestamp).toLocaleString()
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `cop_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast('Audit trail spreadsheet downloaded.', 'success');
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto">
      {/* Title Segment */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Compliance & Audits</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm mt-1">
            Reconcile document categories, department distribution ratios and secure system audit trails.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button 
            onClick={handleExportAudits}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-slate-100 rounded-xl text-xs font-semibold transition-all hover:scale-105"
          >
            <Download className="w-4 h-4 text-indigo-500" /> Export System Logs
          </button>
          
          <button 
            onClick={fetchReportsData}
            className="p-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-xl transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Total Registry Vol</p>
          <p className="text-2xl md:text-3xl font-extrabold">{metrics.totalSubmissions}</p>
          <span className="text-[10px] text-indigo-500 font-semibold bg-indigo-500/10 px-2 py-0.5 rounded-full mt-2 inline-block">Active files</span>
        </div>

        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Approved Ratio</p>
          <p className="text-2xl md:text-3xl font-extrabold text-green-500">
            {metrics.totalSubmissions ? ((metrics.approved / metrics.totalSubmissions) * 100).toFixed(1) : 0}%
          </p>
          <span className="text-[10px] text-green-500 font-semibold bg-green-500/10 px-2 py-0.5 rounded-full mt-2 inline-block">High compliance</span>
        </div>

        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Rejection Frequency</p>
          <p className="text-2xl md:text-3xl font-extrabold text-red-500">
            {metrics.totalSubmissions ? ((metrics.rejected / metrics.totalSubmissions) * 100).toFixed(1) : 0}%
          </p>
          <span className="text-[10px] text-red-500 font-semibold bg-red-500/10 px-2 py-0.5 rounded-full mt-2 inline-block">Returned or rejected</span>
        </div>

        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Avg Auditor Turnaround</p>
          <p className="text-2xl md:text-3xl font-extrabold text-purple-400">{metrics.reviewTimeAvg}</p>
          <span className="text-[10px] text-purple-400 font-semibold bg-purple-400/10 px-2 py-0.5 rounded-full mt-2 inline-block">SLA Compliant</span>
        </div>
      </div>

      {/* Category breakdown pie and department distribution bar chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Pie Chart */}
        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col h-80">
          <h3 className="font-semibold text-sm mb-4">Document Category Proportions</h3>
          <div className="flex-1 w-full text-xs flex flex-col justify-center">
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryChartData.map((entry, index) => (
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
            {/* Legend list */}
            <div className="grid grid-cols-3 gap-1.5 text-[10px] mt-2">
              {categoryChartData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                  <span className="truncate text-slate-500 dark:text-slate-400">{entry.name} ({entry.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Department ratio Bar chart */}
        <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col h-80">
          <h3 className="font-semibold text-sm mb-4">Department Submission Ratios</h3>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff' 
                  }} 
                />
                <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]}>
                  {departmentChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Comprehensive System Log Trail */}
      <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 rounded-2xl backdrop-blur-md overflow-hidden flex flex-col">
        <div className="p-5 border-b border-slate-200 dark:border-white/10">
          <h3 className="font-semibold text-sm">Centralized Audit Logs (Recent 50 Activities)</h3>
          <p className="text-slate-400 text-xs mt-0.5">Immutable audit trails monitoring user state mutations and file registrations.</p>
        </div>

        <div className="w-full">
          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">No entries found.</div>
          ) : (
            <>
              {/* Desktop view table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] uppercase text-slate-500 dark:text-slate-400 font-bold tracking-wider border-b border-slate-200/60 dark:border-white/5 bg-slate-100/50 dark:bg-white/2 select-none">
                      <th className="px-5 py-3">Audit Reference ID</th>
                      <th className="px-5 py-3">Actor Email</th>
                      <th className="px-5 py-3">Action Description</th>
                      <th className="px-5 py-3 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-slate-100 dark:divide-white/5 font-mono">
                    {auditLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                        <td className="px-5 py-3.5 font-semibold text-indigo-600 dark:text-indigo-400">{log.id}</td>
                        <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200 font-medium">{log.user_email}</td>
                        <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 font-sans">{log.action}</td>
                        <td className="px-5 py-3.5 text-right text-slate-400 text-[10px]">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile View Log Cards */}
              <div className="md:hidden flex flex-col divide-y divide-slate-100 dark:divide-white/5 font-mono">
                {auditLogs.map((log: any) => (
                  <div key={log.id} className="p-4 flex flex-col gap-1.5 text-xs hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400 text-[11px]">{log.id}</span>
                      <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleDateString()}</span>
                    </div>
                    <div>
                      <span className="text-[9px] block uppercase text-slate-400 font-semibold font-sans">Actor</span>
                      <span className="text-slate-700 dark:text-slate-200 font-medium block truncate">{log.user_email}</span>
                    </div>
                    <div>
                      <span className="text-[9px] block uppercase text-slate-400 font-semibold font-sans">Action Description</span>
                      <span className="text-slate-600 dark:text-slate-300 font-sans text-xs break-words">{log.action}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
export default ReportsPage;
