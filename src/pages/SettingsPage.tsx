import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  User, Building, Phone, Lock, Loader2, KeyRound, Sparkles, ShieldCheck 
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, updateProfile, addToast } = useAuth();
  
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [phone, setPhone] = useState(user?.phone || '');
  
  // Password updates
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !organization || !phone) {
      addToast('Profile fields cannot be empty.', 'error');
      return;
    }

    if (phone.length !== 10) {
      addToast('Phone number must be exactly 10 digits.', 'error');
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        first_name: firstName,
        last_name: lastName,
        organization,
        phone
      };

      if (password) {
        if (password !== confirmPassword) {
          addToast('New passwords do not match.', 'error');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          addToast('Password must be at least 6 characters.', 'error');
          setLoading(false);
          return;
        }
        payload.password = password;
      }

      await updateProfile(payload);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      // Toast message in context
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-3xl mx-auto">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">System Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm mt-1">
          Review credentials, update user profiles, change secure passwords, and inspect localized metadata.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* Profile overview card left */}
        <div className="bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 rounded-2xl backdrop-blur-md shadow-sm text-center flex flex-col items-center gap-4">
          <img 
            src={`https://ui-avatars.com/api/?name=${user?.first_name}+${user?.last_name}&background=6366f1&color=fff`} 
            alt="Avatar" 
            className="w-20 h-20 rounded-full border-2 border-indigo-500 shadow-xl" 
          />
          <div>
            <h3 className="font-bold text-base">{user?.first_name} {user?.last_name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">{user?.email}</p>
          </div>

          <div className="w-full flex flex-col gap-2 mt-2 pt-4 border-t border-slate-200 dark:border-white/5 text-xs text-left">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Account Role</span>
              <span className="font-bold text-indigo-500 uppercase tracking-wider">{user?.role}</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Account Status</span>
              <span className="font-bold text-green-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {user?.status}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Registered On</span>
              <span className="text-slate-500">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Profile forms card right */}
        <div className="md:col-span-2 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 md:p-8 rounded-2xl backdrop-blur-md shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4 flex items-center gap-1.5 border-b border-slate-200 dark:border-white/5 pb-2">
            <User className="w-5 h-5 text-indigo-500" /> Update Profile details
          </h2>

          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">First Name</label>
                <div className="relative flex items-center">
                  <input 
                    type="text" 
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
                </div>
              </div>
              
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Last Name</label>
                <div className="relative flex items-center">
                  <input 
                    type="text" 
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Organization / Enterprise Name</label>
              <div className="relative flex items-center">
                <input 
                  type="text" 
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100" 
                />
                <Building className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Phone Number</label>
              <div className="relative flex items-center">
                <input 
                  type="text" 
                  required
                  value={phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setPhone(val);
                  }}
                  placeholder="9876543210"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>

            {/* Password updates subsegment */}
            <div className="border-t border-slate-200 dark:border-white/5 pt-4 mt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-indigo-500" /> Security Access Updates
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">New Password</label>
                  <div className="relative flex items-center">
                    <input 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                    />
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Confirm New Password</label>
                  <div className="relative flex items-center">
                    <input 
                      type="password" 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                    />
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-2">Leave blank if you do not wish to alter your secure login password.</p>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="mt-4 w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white py-3 rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Profile Preferences'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
export default SettingsPage;
