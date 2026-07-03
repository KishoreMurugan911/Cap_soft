import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Users, Search, UserPlus, FileEdit, Trash2, ShieldAlert,
  Loader2, Check, X, Shield, KeyRound, ChevronLeft, ChevronRight, AlertCircle
} from 'lucide-react';

export const UsersPage: React.FC = () => {
  const { user, addToast } = useAuth();
  
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  
  // Create / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    organization: '',
    password: '',
    role: 'user',
    status: 'active'
  });
  const [savingUser, setSavingUser] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/users');
      setUsers(res.data);
    } catch (err) {
      addToast('Failed to load system users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async (id: string, email: string) => {
    if (id === user?.id) {
      addToast('You cannot delete your own account.', 'error');
      return;
    }
    if (!window.confirm(`Are you absolutely sure you want to delete user account "${email}"? This will erase all their draft bindings.`)) return;
    
    try {
      await axios.delete(`/api/users/${id}`);
      addToast('User deleted successfully.', 'success');
      fetchUsers();
    } catch (err) {
      addToast('Failed to delete user.', 'error');
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await axios.put(`/api/users/${id}`, { status: nextStatus });
      addToast(`User account status updated to: ${nextStatus}`, 'success');
      fetchUsers();
    } catch (err) {
      addToast('Failed to update account status.', 'error');
    }
  };

  const handleOpenCreateModal = () => {
    setEditUserId(null);
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      organization: '',
      password: '',
      role: 'user',
      status: 'active'
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (targetUser: any) => {
    setEditUserId(targetUser.id);
    setFormData({
      first_name: targetUser.first_name,
      last_name: targetUser.last_name,
      email: targetUser.email,
      phone: targetUser.phone,
      organization: targetUser.organization,
      password: '', // blank to leave unchanged
      role: targetUser.role,
      status: targetUser.status
    });
    setModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const { first_name, last_name, email, phone, organization, password, role, status } = formData;

    if (!first_name || !last_name || !email || !phone || !organization || (!editUserId && !password)) {
      addToast('Please fill out all required fields.', 'error');
      return;
    }

    if (phone.length !== 10) {
      addToast('Phone number must be exactly 10 digits.', 'error');
      return;
    }

    setSavingUser(true);
    try {
      if (editUserId) {
        // Edit API
        await axios.put(`/api/users/${editUserId}`, formData);
        addToast('User updated successfully.', 'success');
      } else {
        // Create API
        await axios.post('/api/users', formData);
        addToast('New user registered successfully.', 'success');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Failed to save user details.';
      addToast(msg, 'error');
    } finally {
      setSavingUser(false);
    }
  };

  // Search & Filter
  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      u.first_name.toLowerCase().includes(search.toLowerCase()) ||
      u.last_name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.organization.toLowerCase().includes(search.toLowerCase());

    const matchesRole = !roleFilter || u.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  // Pagination calculations
  const totalItems = filteredUsers.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto">
      {/* Title Segment */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Identity & Role Directory</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm mt-1">
            Supervise user profile rules, assign reviewer credentials, reset credentials, and audit active directories.
          </p>
        </div>

        <div>
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition-all hover:scale-105"
          >
            <UserPlus className="w-4 h-4" /> Create User Account
          </button>
        </div>
      </div>

      {/* Filter and search parameters */}
      <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search box */}
          <div className="relative flex items-center col-span-1 md:col-span-2">
            <input 
              type="text" 
              placeholder="Search user first name, last name, email or company..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs py-3 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-200 placeholder-slate-400"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          </div>

          {/* Role selector drop */}
          <div>
            <select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs py-3 px-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-700 dark:text-slate-300"
            >
              <option value="">All Account Roles</option>
              <option value="admin">Administrators</option>
              <option value="reviewer">Reviewers</option>
              <option value="user">Users / Submitters</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users table registry card */}
      <div className="bg-white/50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 rounded-2xl backdrop-blur-md overflow-hidden flex flex-col">
        <div className="w-full">
          {loading ? (
            <div className="p-16 text-center">
              <span className="inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3"></span>
              <p className="text-slate-400 text-xs">Querying LDAP user vaults...</p>
            </div>
          ) : paginatedUsers.length === 0 ? (
            <div className="p-16 text-center flex flex-col items-center gap-3">
              <AlertCircle className="w-10 h-10 text-slate-400" />
              <h3 className="font-semibold text-slate-700 dark:text-slate-300">No users found</h3>
              <p className="text-slate-400 text-xs">Try adapting search parameters or add a new user account.</p>
            </div>
          ) : (
            <>
              {/* Desktop view table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] uppercase text-slate-500 dark:text-slate-400 font-bold tracking-widest border-b border-slate-200 dark:border-white/5 bg-slate-100/50 dark:bg-white/2 select-none">
                      <th className="px-6 py-4">User Detail</th>
                      <th className="px-6 py-4">Organization</th>
                      <th className="px-6 py-4">Phone Number</th>
                      <th className="px-6 py-4">Role Classification</th>
                      <th className="px-6 py-4">Directory Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
                    {paginatedUsers.map((u: any) => {
                      const isActive = u.status === 'active';
                      const isCurrentUser = u.id === user?.id;
                      
                      return (
                        <tr key={u.id} className="hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img 
                                src={`https://ui-avatars.com/api/?name=${u.first_name}+${u.last_name}&background=6366f1&color=fff`} 
                                alt="Avatar" 
                                className="w-8 h-8 rounded-full border border-slate-200 dark:border-white/10 shrink-0" 
                              />
                              <div>
                                <p className="font-semibold text-slate-800 dark:text-slate-100">
                                  {u.first_name} {u.last_name} {isCurrentUser && <span className="text-[10px] bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 px-1.5 py-0.2 rounded font-mono ml-1">You</span>}
                                </p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">{u.organization}</td>
                          <td className="px-6 py-4 text-slate-500 dark:text-slate-400 font-mono">{u.phone}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold border capitalize
                              ${u.role === 'admin' ? 'bg-red-500/10 border-red-500/20 text-red-500' :
                                u.role === 'reviewer' ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' :
                                'bg-blue-500/10 border-blue-500/20 text-blue-400'
                              }`}
                            >
                              <Shield className="w-3 h-3" />
                              {u.role}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => handleToggleStatus(u.id, u.status)}
                              disabled={isCurrentUser}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all
                                ${isActive 
                                  ? 'bg-green-500/10 border-green-500/20 text-green-500 hover:bg-green-500/25' 
                                  : 'bg-slate-500/10 border-slate-500/20 text-slate-400 hover:bg-slate-500/25'
                                } disabled:opacity-50`}
                              title={isCurrentUser ? 'Cannot toggle self' : 'Click to change status'}
                            >
                              {isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2.5">
                              <button 
                                onClick={() => handleOpenEditModal(u)}
                                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                                title="Edit details"
                              >
                                <FileEdit className="w-4 h-4" />
                              </button>
                              
                              <button 
                                onClick={() => handleDeleteUser(u.id, u.email)}
                                disabled={isCurrentUser}
                                className="p-1 text-slate-400 hover:text-red-500 disabled:opacity-30 transition-colors"
                                title="Delete User account"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile View User Cards */}
              <div className="md:hidden flex flex-col divide-y divide-slate-100 dark:divide-white/5">
                {paginatedUsers.map((u: any) => {
                  const isActive = u.status === 'active';
                  const isCurrentUser = u.id === user?.id;
                  
                  return (
                    <div key={u.id} className="p-4 flex flex-col gap-3 hover:bg-slate-100/30 dark:hover:bg-white/2 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <img 
                            src={`https://ui-avatars.com/api/?name=${u.first_name}+${u.last_name}&background=6366f1&color=fff`} 
                            alt="Avatar" 
                            className="w-8 h-8 rounded-full border border-slate-200 dark:border-white/10 shrink-0" 
                          />
                          <div>
                            <h4 className="font-semibold text-slate-800 dark:text-slate-100 text-xs">
                              {u.first_name} {u.last_name}
                              {isCurrentUser && (
                                <span className="text-[9px] bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 px-1 rounded font-mono ml-1">You</span>
                              )}
                            </h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{u.email}</p>
                          </div>
                        </div>
                        
                        <button
                          onClick={() => handleToggleStatus(u.id, u.status)}
                          disabled={isCurrentUser}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all
                            ${isActive 
                              ? 'bg-green-500/10 border-green-500/20 text-green-500 hover:bg-green-500/25' 
                              : 'bg-slate-500/10 border-slate-500/20 text-slate-400 hover:bg-slate-500/25'
                            } disabled:opacity-50`}
                          title={isCurrentUser ? 'Cannot toggle self' : 'Click to change status'}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100/30 dark:bg-white/2 p-2 rounded-xl">
                        <div>
                          <span className="text-[9px] block uppercase text-slate-400 font-semibold">Organization</span>
                          <span className="text-slate-700 dark:text-slate-300 truncate block">{u.organization}</span>
                        </div>
                        <div>
                          <span className="text-[9px] block uppercase text-slate-400 font-semibold">Phone</span>
                          <span className="text-slate-700 dark:text-slate-300 font-mono block">{u.phone}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold border capitalize
                          ${u.role === 'admin' ? 'bg-red-500/10 border-red-500/20 text-red-500' :
                            u.role === 'reviewer' ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' :
                            'bg-blue-500/10 border-blue-500/20 text-blue-400'
                          }`}
                        >
                          <Shield className="w-3 h-3" />
                          {u.role}
                        </span>

                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => handleOpenEditModal(u)}
                            className="flex items-center gap-1 py-1 px-2.5 text-[11px] border border-slate-200 dark:border-white/10 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 transition-all"
                            title="Edit details"
                          >
                            <FileEdit className="w-3.5 h-3.5" /> Edit
                          </button>
                          
                          <button 
                            onClick={() => handleDeleteUser(u.id, u.email)}
                            disabled={isCurrentUser}
                            className="flex items-center gap-1 py-1 px-2.5 text-[11px] border border-red-500/20 rounded-lg hover:bg-red-500/5 text-red-500 disabled:opacity-30 transition-colors"
                            title="Delete User account"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 dark:border-white/5 bg-slate-100/50 dark:bg-white/2 flex items-center justify-between text-xs select-none">
            <span className="text-slate-500">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} accounts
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

      {/* Create / Edit Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setModalOpen(false)}></div>
          
          <div className="relative z-10 w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 md:p-8 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col gap-5 text-slate-800 dark:text-slate-100 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 pb-3">
              <h3 className="text-lg font-bold flex items-center gap-2 text-indigo-500">
                <Users className="w-5 h-5 text-indigo-500" />
                {editUserId ? 'Modify User Profile' : 'Register New User'}
              </h3>
              <button 
                onClick={() => setModalOpen(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-400 hover:text-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">First Name</label>
                  <input 
                    type="text" 
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    placeholder="John"
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Last Name</label>
                  <input 
                    type="text" 
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    placeholder="Doe"
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Organization</label>
                <input 
                  type="text" 
                  required
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  placeholder="Compliance Dept / Acme"
                  className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Email Address</label>
                  <input 
                    type="email" 
                    required
                    disabled={!!editUserId}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="john@company.com"
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 disabled:opacity-50" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Phone Number</label>
                  <input 
                    type="text" 
                    required
                    value={formData.phone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setFormData({ ...formData, phone: val });
                    }}
                    placeholder="9876543210"
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Account Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg text-slate-700 dark:text-slate-300"
                  >
                    <option value="user">User (Submitter)</option>
                    <option value="reviewer">Reviewer</option>
                    <option value="admin">Admin (Full access)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Security Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg text-slate-700 dark:text-slate-300"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Deactivated</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {editUserId ? 'Change Password (Leave blank to keep current)' : 'Security Password'}
                </label>
                <div className="relative flex items-center">
                  <input 
                    type="password" 
                    required={!editUserId}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full text-xs p-2.5 pl-10 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                  />
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3" />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white rounded-lg text-xs font-bold shadow-md flex items-center gap-1.5"
                >
                  {savingUser ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default UsersPage;
