import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FileText, Mail, ArrowLeft, Loader2, Key, Sun, Moon } from 'lucide-react';
import BackgroundBlobs from '../components/BackgroundBlobs';
import CapAiLogo from '../components/CapAiLogo';

export const ForgotPasswordPage: React.FC = () => {
  const { forgotPassword, addToast } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      addToast('Please enter your email address.', 'error');
      return;
    }
    setLoading(true);
    try {
      await forgotPassword(email);
      setSubmitted(true);
    } catch (err) {
      // Handled by AuthContext
    } finally {
      setLoading(false);
    }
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

      <div className="relative z-10 w-full max-w-md bg-white/60 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-8 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col gap-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <CapAiLogo showText={true} size="md" />
          </Link>
          <h2 className="text-2xl font-bold">Recover Password</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">We will send you a simulated link to change your password</p>
        </div>

        {submitted ? (
          <div className="flex flex-col gap-4 text-center">
            <div className="w-12 h-12 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto">
              <Key className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-sm text-green-600 dark:text-green-400">Instructions Sent</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              If an account is associated with <span className="font-mono text-slate-800 dark:text-slate-100">{email}</span>, you will receive an audit log update and email verification instructions shortly.
            </p>
            <Link 
              to="/reset-password" 
              className="bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-xs font-semibold shadow-md transition-all mt-2"
            >
              Proceed to Reset Form
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Email Address</label>
              <div className="relative flex items-center">
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full text-xs py-2.5 pl-10 pr-4 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-100 placeholder-slate-400" 
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white py-3 rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Reset Instructions'}
            </button>
          </form>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-white/5 pt-4 mt-2">
          <Link to="/login" className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
export default ForgotPasswordPage;
