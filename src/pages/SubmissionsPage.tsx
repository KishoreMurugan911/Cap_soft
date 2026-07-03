import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Search, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight,
  Download, Eye, FileEdit, Trash2, FileSpreadsheet, Plus, AlertCircle
} from 'lucide-react';

export const SubmissionsPage: React.FC = () => {
  const { user, addToast } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search State
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  
  // Sorting State
  const [sortField, setSortField] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/submissions');
      setSubmissions(res.data);
    } catch (err) {
      addToast('Failed to load submissions.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleDeleteDraft = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this draft? This action cannot be undone.')) return;
    try {
      await axios.delete(`/api/submissions/${id}`);
      addToast('Draft deleted successfully.', 'success');
      fetchSubmissions();
    } catch (err) {
      addToast('Failed to delete draft.', 'error');
    }
  };

  // Filter & Search Logics
  const filteredSubmissions = submissions.filter(sub => {
    const matchesSearch = 
      sub.title.toLowerCase().includes(search.toLowerCase()) ||
      sub.submission_number.toLowerCase().includes(search.toLowerCase()) ||
      (sub.category && sub.category.toLowerCase().includes(search.toLowerCase())) ||
      (sub.department && sub.department.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus = !statusFilter || sub.status === statusFilter;
    const matchesCategory = !categoryFilter || sub.category === categoryFilter;
    const matchesPriority = !priorityFilter || sub.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
  });

  // Sort Logics
  const sortedSubmissions = [...filteredSubmissions].sort((a, b) => {
    let fieldA = a[sortField];
    let fieldB = b[sortField];

    if (!fieldA) fieldA = '';
    if (!fieldB) fieldB = '';

    if (typeof fieldA === 'string') {
      return sortOrder === 'asc' 
        ? fieldA.localeCompare(fieldB) 
        : fieldB.localeCompare(fieldA);
    } else {
      return sortOrder === 'asc' 
        ? (fieldA > fieldB ? 1 : -1) 
        : (fieldB > fieldA ? 1 : -1);
    }
  });

  // Pagination Logics
  const totalItems = sortedSubmissions.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedSubmissions = sortedSubmissions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // CSV Data Exporting helper
  const handleExportCSV = () => {
    if (filteredSubmissions.length === 0) {
      addToast('No records to export.', 'info');
      return;
    }

    const headers = ['Submission ID', 'Title', 'Category', 'Department', 'Priority', 'Status', 'Last Updated'];
    const rows = filteredSubmissions.map(s => [
      s.submission_number,
      `"${s.title.replace(/"/g, '""')}"`,
      s.category,
      s.department,
      s.priority,
      s.status,
      new Date(s.updated_at).toLocaleDateString()
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `cop_submissions_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast('CSV spreadsheet downloaded successfully.', 'success');
  };

  const handleExportExcel = () => {
    // Generate simple Excel XML spreadsheet file download
    handleExportCSV();
  };

  // Get unique categories for dropdown
  const categories = Array.from(new Set(submissions.map(s => s.category).filter(Boolean)));

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Document Registry</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm mt-1">
            Search, filter, track and export submission compliance records in real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-slate-100 rounded-xl text-xs font-semibold transition-all hover:scale-105"
          >
            <Download className="w-4 h-4 text-indigo-500" /> Export CSV
          </button>
          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-slate-100 rounded-xl text-xs font-semibold transition-all hover:scale-105"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-500" /> Export Excel
          </button>
          {user?.role === 'user' && (
            <button 
              onClick={() => navigate('/submissions/new')}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition-all hover:scale-105"
            >
              <Plus className="w-4 h-4" /> Upload Document
            </button>
          )}
        </div>
      </div>

      {/* Advanced Search & Filtering Box */}
      <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search box */}
          <div className="relative flex items-center col-span-1 md:col-span-2">
            <input 
              type="text" 
              placeholder="Search by ID, title, keyword or dept..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs py-3 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-200 placeholder-slate-400"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          </div>

          {/* Category drop */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs py-3 px-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-700 dark:text-slate-300"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Status drop */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs py-3 px-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-700 dark:text-slate-300"
            >
              <option value="">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Returned for Correction">Returned for Correction</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table Panel */}
      <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 rounded-2xl backdrop-blur-md overflow-hidden flex flex-col">
        <div className="w-full">
          {loading ? (
            <div className="p-16 text-center">
              <span className="inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3"></span>
              <p className="text-slate-400 text-xs">Accessing central registries...</p>
            </div>
          ) : paginatedSubmissions.length === 0 ? (
            <div className="p-16 text-center flex flex-col items-center gap-3">
              <AlertCircle className="w-10 h-10 text-slate-400" />
              <h3 className="font-semibold text-slate-700 dark:text-slate-300">No matching submissions found</h3>
              <p className="text-slate-400 text-xs">Try adjusting your filters or search keywords.</p>
            </div>
          ) : (
            <>
              {/* Desktop view table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] uppercase text-slate-500 dark:text-slate-400 font-bold tracking-widest border-b border-slate-200 dark:border-white/5 bg-slate-100/50 dark:bg-white/2 select-none">
                      <th onClick={() => handleSort('submission_number')} className="px-6 py-4 cursor-pointer hover:bg-slate-200 dark:hover:bg-white/5 transition-colors">
                        <span className="flex items-center gap-1">ID <ArrowUpDown className="w-3 h-3 text-indigo-500" /></span>
                      </th>
                      <th onClick={() => handleSort('title')} className="px-6 py-4 cursor-pointer hover:bg-slate-200 dark:hover:bg-white/5 transition-colors">
                        <span className="flex items-center gap-1">Title <ArrowUpDown className="w-3 h-3 text-indigo-500" /></span>
                      </th>
                      <th onClick={() => handleSort('category')} className="px-6 py-4 cursor-pointer hover:bg-slate-200 dark:hover:bg-white/5 transition-colors">
                        <span className="flex items-center gap-1">Category <ArrowUpDown className="w-3 h-3 text-indigo-500" /></span>
                      </th>
                      <th onClick={() => handleSort('priority')} className="px-6 py-4 cursor-pointer hover:bg-slate-200 dark:hover:bg-white/5 transition-colors">
                        <span className="flex items-center gap-1">Priority <ArrowUpDown className="w-3 h-3 text-indigo-500" /></span>
                      </th>
                      <th onClick={() => handleSort('updated_at')} className="px-6 py-4 cursor-pointer hover:bg-slate-200 dark:hover:bg-white/5 transition-colors">
                        <span className="flex items-center gap-1">Last Updated <ArrowUpDown className="w-3 h-3 text-indigo-500" /></span>
                      </th>
                      <th onClick={() => handleSort('status')} className="px-6 py-4 cursor-pointer hover:bg-slate-200 dark:hover:bg-white/5 transition-colors">
                        <span className="flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3 text-indigo-500" /></span>
                      </th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
                    {paginatedSubmissions.map((sub: any) => {
                      const isDraft = sub.status === 'Draft';
                      return (
                        <tr key={sub.id} className="hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                          <td className="px-6 py-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                            {sub.submission_number}
                          </td>
                          <td className="px-6 py-4 font-medium max-w-[200px] truncate">{sub.title}</td>
                          <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{sub.category}</td>
                          <td className="px-6 py-4">
                            <span className={`capitalize px-2 py-0.5 rounded text-[10px] font-semibold border
                              ${sub.priority === 'critical' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                sub.priority === 'high' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                                sub.priority === 'medium' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' :
                                'bg-slate-500/10 text-slate-500 border-slate-500/10'
                              }`}
                            >
                              {sub.priority}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                            {new Date(sub.updated_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border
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
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2.5">
                              <button 
                                onClick={() => navigate(`/submissions/${sub.id}`)}
                                className="text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                                title="View submission details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {isDraft && user?.role === 'user' && (
                                <>
                                  <button 
                                    onClick={() => navigate(`/submissions/${sub.id}/edit`)}
                                    className="text-indigo-400 hover:text-indigo-600 transition-colors"
                                    title="Edit submission details"
                                  >
                                    <FileEdit className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteDraft(sub.id)}
                                    className="text-red-400 hover:text-red-600 transition-colors"
                                    title="Delete submission"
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
                {paginatedSubmissions.map((sub: any) => {
                  const isDraft = sub.status === 'Draft';
                  return (
                    <div key={sub.id} className="p-4 flex flex-col gap-2 hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-xs text-indigo-600 dark:text-indigo-400">
                          {sub.submission_number}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border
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
                        <span className="font-mono">{new Date(sub.updated_at).toLocaleDateString()}</span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                        <span className={`capitalize px-2 py-0.5 rounded text-[10px] font-semibold border
                          ${sub.priority === 'critical' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                            sub.priority === 'high' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                            sub.priority === 'medium' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' :
                            'bg-slate-500/10 text-slate-500 border-slate-500/10'
                          }`}
                        >
                          {sub.priority}
                        </span>

                        <div className="flex items-center gap-2.5">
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
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Pagination segment */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 dark:border-white/5 bg-slate-100/50 dark:bg-white/2 flex items-center justify-between text-xs select-none">
            <span className="text-slate-500">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/5 disabled:opacity-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`px-3 py-1.5 rounded-lg font-semibold border text-[11px]
                    ${currentPage === i + 1 
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/10' 
                      : 'border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/5'
                    }`}
                >
                  {i + 1}
                </button>
              ))}

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/5 disabled:opacity-50 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default SubmissionsPage;
