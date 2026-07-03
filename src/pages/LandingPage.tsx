import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  FileText, Shield, Zap, RefreshCw, Send, CheckCircle, 
  HelpCircle, MessageSquare, ArrowRight, Sun, Moon, Sparkles, Mail, Building2, PhoneCall
} from 'lucide-react';
import BackgroundBlobs from '../components/BackgroundBlobs';
import CapAiLogo from '../components/CapAiLogo';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [emailQuery, setEmailQuery] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [faqOpen, setFaqOpen] = useState<{ [key: number]: boolean }>({});

  const toggleFaq = (index: number) => {
    setFaqOpen(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Thank you for contacting us! We will get back to you within 24 hours.');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
      <BackgroundBlobs />

      {/* Sticky Top Navbar */}
      <nav id="landing-navbar" className="sticky top-0 z-50 w-full border-b border-slate-200/50 dark:border-white/10 bg-white/60 dark:bg-slate-950/60 backdrop-blur-xl px-4 md:px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CapAiLogo showText={true} size="sm" />
        </div>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a href="#about" className="hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors">About</a>
          <a href="#features" className="hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors">Features</a>
          <a href="#workflow" className="hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors">Workflow</a>
          <a href="#faq" className="hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors">FAQ</a>
          <a href="#contact" className="hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors">Contact</a>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button 
            onClick={toggleTheme} 
            className="p-1.5 hover:bg-slate-200/50 dark:hover:bg-white/5 rounded-full text-slate-500 dark:text-slate-400 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          
          {user ? (
            <Link 
              to="/dashboard" 
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-1.5"
            >
              Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <>
              <Link 
                to="/login" 
                className="text-slate-600 dark:text-slate-300 hover:text-indigo-500 dark:hover:text-indigo-400 text-xs font-semibold px-2.5 py-1.5 transition-colors"
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <header id="hero" className="relative z-10 max-w-5xl mx-auto px-6 pt-16 pb-20 text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-full text-xs font-semibold border border-indigo-500/20 mb-6 animate-pulse">
          <Sparkles className="w-3.5 h-3.5" />
          Enterprise-Grade Documents Management
        </div>
        
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-slate-700 to-slate-600 dark:from-white dark:via-slate-200 dark:to-slate-400 leading-tight">
          Smarter Submissions.<br />Seamless Approvals.
        </h1>
        
        <p className="text-slate-500 dark:text-slate-400 text-base md:text-lg max-w-2xl mb-8 leading-relaxed">
          The all-in-one portal designed for high-performance enterprises to submit documentation, collaborate, track approval lifecycles, and maintain robust audit compliance.
        </p>

        <div className="flex flex-wrap gap-4 justify-center">
          <Link 
            to="/register" 
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-full text-sm font-semibold shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/35 hover:-translate-y-0.5 transition-all flex items-center gap-2"
          >
            Get Started Now <ArrowRight className="w-4 h-4" />
          </Link>
          <a 
            href="#features" 
            className="bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 px-6 py-3 rounded-full text-sm font-semibold transition-all"
          >
            Learn More
          </a>
        </div>
      </header>

      {/* About Section */}
      <section id="about" className="relative z-10 max-w-5xl mx-auto px-6 py-16 border-t border-slate-200/50 dark:border-white/5">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
              Designed for Speed, Engineered for Compliance
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm md:text-base leading-relaxed mb-4">
              COP Corporate brings speed and structure to corporate processes. By automating workflows and introducing strict roles-based rulesets, we completely replace loose email attachments and disjointed spreadsheets.
            </p>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              From security reviews to marketing deliverables, every submission follows an absolute visual state-machine. Administrators manage compliance through complete audit logs and robust analytics reports.
            </p>
          </div>
          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 rounded-2xl backdrop-blur-md shadow-xl">
            <h3 className="font-semibold text-lg mb-3">Enterprise Features At-A-Glance</h3>
            <ul className="flex flex-col gap-3 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                Drag-and-drop secure file uploading up to 50MB
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                Audit Logs tracing every single login, edit, and status update
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                Automated email alerts & real-time dashboard notifications
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                CSV and Excel data exports for offline reporting
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="relative z-10 max-w-5xl mx-auto px-6 py-16 border-t border-slate-200/50 dark:border-white/5">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-3">Robust Capabilities</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto">
            Everything you need to collect files, review submissions, assign reviewers, and maintain full data transparency.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 rounded-2xl backdrop-blur-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-10 h-10 bg-indigo-500/10 text-indigo-500 rounded-lg flex items-center justify-center mb-4">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base mb-2">Role-Based Protection</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Define clean user boundaries: Guests register, Users upload drafts, Reviewers assess, and Admins supervise all settings and user logs.
            </p>
          </div>

          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 rounded-2xl backdrop-blur-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-10 h-10 bg-purple-500/10 text-purple-500 rounded-lg flex items-center justify-center mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base mb-2">High Speed Transfers</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Accept PDF, Word, Excel, images, and Zip assets. Track upload percentage progress with lightning-fast local server response times.
            </p>
          </div>

          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 rounded-2xl backdrop-blur-md hover:-translate-y-1 transition-all duration-300">
            <div className="w-10 h-10 bg-pink-500/10 text-pink-500 rounded-lg flex items-center justify-center mb-4">
              <RefreshCw className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-base mb-2">Adaptive States</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Track work from Draft, to Submitted, Under Review, Returned, and finally Approved/Rejected. Smooth workflow transition guarantees clarity.
            </p>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="relative z-10 max-w-5xl mx-auto px-6 py-16 border-t border-slate-200/50 dark:border-white/5">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-3">The Approval Cycle</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto">
            From creation to archive, see how documents transit through the platform.
          </p>
        </div>

        <div className="grid md:grid-cols-4 gap-4 relative">
          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-5 rounded-2xl text-center relative">
            <div className="w-8 h-8 bg-indigo-500/10 text-indigo-500 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xs">1</div>
            <h4 className="font-semibold text-sm mb-1">Create & Draft</h4>
            <p className="text-slate-500 dark:text-slate-400 text-[11px]">Fill out fields and store drafts without committing immediately.</p>
          </div>

          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-5 rounded-2xl text-center">
            <div className="w-8 h-8 bg-purple-500/10 text-purple-500 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xs">2</div>
            <h4 className="font-semibold text-sm mb-1">Upload & Lock</h4>
            <p className="text-slate-500 dark:text-slate-400 text-[11px]">Submit files. Form details freeze to prevent unauthorized alterations.</p>
          </div>

          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-5 rounded-2xl text-center">
            <div className="w-8 h-8 bg-pink-500/10 text-pink-500 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xs">3</div>
            <h4 className="font-semibold text-sm mb-1">Review & Comment</h4>
            <p className="text-slate-500 dark:text-slate-400 text-[11px]">Assigned reviewers audit. Post correction requests or clarifications.</p>
          </div>

          <div className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-5 rounded-2xl text-center">
            <div className="w-8 h-8 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xs">4</div>
            <h4 className="font-semibold text-sm mb-1">Approval & Archive</h4>
            <p className="text-slate-500 dark:text-slate-400 text-[11px]">Get a final Approved status or safe archival logs storage.</p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="relative z-10 max-w-4xl mx-auto px-6 py-16 border-t border-slate-200/50 dark:border-white/5">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">Frequently Asked Questions</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Clear insights on limits, files, and standard enterprise security policies.</p>
        </div>

        <div className="flex flex-col gap-3">
          {[
            { q: "What types of files are supported for uploads?", a: "We support PDF, DOCX, XLSX, JPG, PNG, and ZIP files. Each file can be up to 50MB in size, and you can attach multiple items per submission form." },
            { q: "Can I save my submission progress and resume later?", a: "Yes. Choose 'Save as Draft' in the form. You can edit, delete, or update drafts freely in your personal history table until you hit 'Submit'." },
            { q: "How do reviewers ask for corrections?", a: "A reviewer can return a submission with the status 'Returned for Correction' and add remarks or comments specifying the adjustments needed. The original user will be notified to revise and resubmit." },
            { q: "Does the system maintain an audit history?", a: "Absolutely. All major database actions (registrations, logins, creation, edits, state machine changes) are logged securely in the Audit Logs page for administrative review." }
          ].map((item, idx) => (
            <div key={idx} className="bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden backdrop-blur-md">
              <button 
                onClick={() => toggleFaq(idx)}
                className="w-full text-left p-4 flex items-center justify-between font-semibold text-sm hover:bg-slate-100 dark:hover:bg-white/2 transition-colors"
              >
                <span className="flex items-center gap-2"><HelpCircle className="w-5 h-5 text-indigo-400" /> {item.q}</span>
                <span className="text-slate-400 font-bold">{faqOpen[idx] ? '−' : '+'}</span>
              </button>
              {faqOpen[idx] && (
                <div className="p-4 pt-0 text-slate-500 dark:text-slate-400 text-xs leading-relaxed border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-transparent">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="relative z-10 max-w-4xl mx-auto px-6 py-16 border-t border-slate-200/50 dark:border-white/5">
        <div className="grid md:grid-cols-5 gap-8 items-start">
          <div className="md:col-span-2">
            <h2 className="text-2xl font-bold tracking-tight mb-3">Get in Touch</h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed mb-6">
              Need assistance with compliance, custom workflows, or enterprise deployment? Shoot us a message or drop by our headquarters.
            </p>
            
            <div className="flex flex-col gap-3 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-indigo-500" />
                <span>Cap Corporate Ltd ,Chennai-600004</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-indigo-500" />
                <span>support@capcorporate.com</span>
              </div>
              <div className="flex items-center gap-2.5">
                <PhoneCall className="w-4 h-4 text-indigo-500" />
                <span>+1 (91) 555-0199</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 bg-white/40 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 rounded-2xl backdrop-blur-md">
            <form onSubmit={handleContactSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Your Name</label>
                  <input 
                    type="text" 
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Email Address</label>
                  <input 
                    type="email" 
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Message Detail</label>
                <textarea 
                  rows={3}
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200" 
                />
              </div>
              <button 
                type="submit" 
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-1.5"
              >
                Send Message <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200/50 dark:border-white/5 py-8 text-center text-xs text-slate-400">
        <p className="mb-2">© {new Date().getFullYear()} COP Corporate Inc. All rights reserved.</p>
        <p className="text-[10px] text-slate-500">Secured with AES-256 and JWT session validation.</p>
      </footer>
    </div>
  );
};
export default LandingPage;
