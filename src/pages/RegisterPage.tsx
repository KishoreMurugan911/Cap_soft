import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FileText, Mail, Lock, User, Building, Phone, ArrowLeft, Loader2, Sun, Moon } from 'lucide-react';
import BackgroundBlobs from '../components/BackgroundBlobs';
import CapAiLogo from '../components/CapAiLogo';

export const RegisterPage: React.FC = () => {
  const { registerUser, addToast } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    organization: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { first_name, last_name, organization, email, phone, password, confirm_password } = formData;

    if (!first_name || !last_name || !organization || !email || !phone || !password || !confirm_password) {
      addToast('Please fill out all fields.', 'error');
      return;
    }

    if (phone.length !== 10) {
      addToast('Phone number must be exactly 10 digits.', 'error');
      return;
    }

    if (password !== confirm_password) {
      addToast('Passwords do not match.', 'error');
      return;
    }

    if (password.length < 6) {
      addToast('Password must be at least 6 characters long.', 'error');
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        first_name,
        last_name,
        organization,
        email,
        phone,
        password
      });
      navigate('/login');
    } catch (err) {
      // Toast message is handled by AuthContext
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    if (e.target.name === 'phone') {
      value = value.replace(/\D/g, '').slice(0, 10);
    }
    setFormData({
      ...formData,
      [e.target.name]: value
    });
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans p-6 overflow-hidden">
      <BackgroundBlobs />

      {/* Floating Theme Toggle */}
      <div className="absolute top-6 right-6 z-20">
        <button 
          type="button"
          onClick={toggleTheme} 
          className="p-2.5 bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-full text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 shadow-sm backdrop-blur-md transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center"
          title="Toggle Theme"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-lg bg-white/60 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-8 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col gap-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <CapAiLogo showText={true} size="md" />
          </Link>
          <h2 className="text-2xl font-bold">Create Enterprise Account</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Register as a user to start submitting reports</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">First Name</label>
              <div className="relative flex items-center">
                <input 
                  type="text" 
                  name="first_name"
                  required
                  value={formData.first_name}
                  onChange={handleInputChange}
                  placeholder="John"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Last Name</label>
              <div className="relative flex items-center">
                <input 
                  type="text" 
                  name="last_name"
                  required
                  value={formData.last_name}
                  onChange={handleInputChange}
                  placeholder="Doe"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Organization</label>
            <div className="relative flex items-center">
              <input 
                type="text" 
                name="organization"
                required
                value={formData.organization}
                onChange={handleInputChange}
                placeholder="Acme Enterprise Ltd."
                className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
              />
              <Building className="w-4 h-4 text-slate-400 absolute left-3.5" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Email Address</label>
              <div className="relative flex items-center">
                <input 
                  type="email" 
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="john.doe@company.com"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Phone Number</label>
              <div className="relative flex items-center">
                <input 
                  type="text" 
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="9876543210"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Password</label>
              <div className="relative flex items-center">
                <input 
                  type="password" 
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="••••••••"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Confirm Password</label>
              <div className="relative flex items-center">
                <input 
                  type="password" 
                  name="confirm_password"
                  required
                  value={formData.confirm_password}
                  onChange={handleInputChange}
                  placeholder="••••••••"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white py-3 rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Register Enterprise Account'}
          </button>
        </form>

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-white/5 pt-4">
          <Link to="/login" className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
          <p className="text-xs text-slate-400 select-none">Protected by secure JWT</p>
        </div>
      </div>
    </div>
  );
};
export default RegisterPage;
