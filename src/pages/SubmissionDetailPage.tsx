import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  ArrowLeft, Download, FileText, CheckCircle, MessageSquare, 
  Send, User, Clock, ShieldAlert, Check, X, Undo2, Loader2, Sparkles, Building
} from 'lucide-react';

export const SubmissionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, addToast } = useAuth();

  const [sub, setSub] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [reviewers, setReviewers] = useState<any[]>([]);
  const [selectedReviewerId, setSelectedReviewerId] = useState('');

  const fetchSubmission = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/submissions/${id}`);
      setSub(res.data);
      setSelectedReviewerId(res.data.assigned_reviewer_id || '');

      // Load reviewers list if admin
      if (user?.role === 'admin') {
        const uRes = await axios.get('/api/users');
        setReviewers(uRes.data.filter((u: any) => u.role === 'reviewer' || u.role === 'admin'));
      }
    } catch (err) {
      addToast('Error fetching submission details.', 'error');
      navigate('/submissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmission();
  }, [id]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setPostingComment(true);
    try {
      // Reviewers or Admins or Users can comment. We'll put it as comment body
      await axios.put(`/api/submissions/${id}`, { comment: comment.trim() });
      addToast('Comment posted successfully.', 'success');
      setComment('');
      fetchSubmission();
    } catch (err) {
      addToast('Failed to post comment.', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!window.confirm(`Are you sure you want to transition this submission to: "${newStatus}"?`)) return;
    try {
      await axios.put(`/api/submissions/${id}`, { status: newStatus });
      addToast(`Submission transitioned to: ${newStatus}`, 'success');
      fetchSubmission();
    } catch (err) {
      addToast('Failed to transition submission state.', 'error');
    }
  };

  const handleAssignReviewer = async () => {
    try {
      await axios.put(`/api/submissions/${id}`, { assigned_reviewer_id: selectedReviewerId });
      addToast('Assigned reviewer updated successfully.', 'success');
      fetchSubmission();
    } catch (err) {
      addToast('Failed to assign reviewer.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-4" />
        <p className="text-slate-400 text-xs">Retrieving audit record and files...</p>
      </div>
    );
  }

  if (!sub) return null;

  const isUserOwner = sub.user_id === user?.id;
  const isReviewerOrAdmin = user?.role === 'admin' || user?.role === 'reviewer';

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto">
      {/* Detail header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/submissions')}
            className="p-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-xl hover:-translate-x-0.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400 font-bold">{sub.submission_number}</span>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase
                ${sub.status === 'Approved' ? 'bg-green-500/10 border-green-500/20 text-green-500' :
                  sub.status === 'Rejected' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                  sub.status === 'Under Review' ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' :
                  sub.status === 'Returned for Correction' ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' :
                  sub.status === 'Draft' ? 'bg-slate-500/10 border-slate-500/20 text-slate-400' :
                  'bg-blue-500/10 border-blue-500/20 text-blue-400'
                }`}
              >
                {sub.status}
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-extrabold tracking-tight mt-1">{sub.title}</h1>
          </div>
        </div>

        {/* Edit button if draft & owner */}
        {sub.status === 'Draft' && isUserOwner && (
          <Link 
            to={`/submissions/${sub.id}/edit`}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 text-center"
          >
            Edit Submission Draft
          </Link>
        )}
      </div>

      {/* Grid: Details Bento Panel and Comments/Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Form Details Card */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 rounded-2xl backdrop-blur-md shadow-sm flex flex-col gap-5">
            <div className="border-b border-slate-200 dark:border-white/5 pb-4">
              <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400 mb-2">General Specification</h3>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-slate-400 font-semibold">Category</p>
                  <p className="font-semibold text-indigo-500 mt-0.5">{sub.category}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-semibold">Department</p>
                  <p className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">{sub.department}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-semibold">Priority Classification</p>
                  <p className="font-bold text-slate-700 dark:text-slate-200 mt-0.5 uppercase">{sub.priority}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-semibold">Created / Updated</p>
                  <p className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                    {new Date(sub.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400 mb-2.5">Scope Description</h3>
              <div className="p-4 bg-slate-100/30 dark:bg-white/2 rounded-xl text-xs leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap border border-slate-200/50 dark:border-white/5">
                {sub.description}
              </div>
            </div>

            {sub.remarks && (
              <div>
                <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400 mb-2">Remarks</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 italic bg-amber-500/5 p-3 rounded-xl border border-amber-500/10">
                  {sub.remarks}
                </p>
              </div>
            )}

            {/* Attachments Section */}
            <div>
              <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400 mb-3">Compliance Attachments ({sub.files?.length || 0})</h3>
              {!sub.files || sub.files.length === 0 ? (
                <p className="text-xs text-slate-500">No attachments found in this record.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sub.files.map((file: any) => (
                    <div key={file.id} className="p-3 bg-slate-100/30 dark:bg-white/2 border border-slate-200/50 dark:border-white/5 rounded-xl flex items-center justify-between gap-3 overflow-hidden">
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <FileText className="w-5 h-5 text-indigo-400 shrink-0" />
                        <div className="overflow-hidden">
                          <p className="text-xs font-semibold truncate text-slate-700 dark:text-slate-200" title={file.file_name}>{file.file_name}</p>
                          <p className="text-[10px] text-slate-500">{(file.file_size / (1024 * 1024)).toFixed(2)} MB</p>
                        </div>
                      </div>

                      {/* Download Link */}
                      <a 
                        href={file.file_path} 
                        download={file.file_name}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-slate-200/55 dark:bg-white/5 hover:bg-slate-300 dark:hover:bg-white/10 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors shrink-0"
                        title="Download file"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Reviewer / Admin Workflow Control Box */}
          {isReviewerOrAdmin && sub.status !== 'Draft' && (
            <div className="bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col gap-4">
              <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400">Workflow Transitions</h3>
              
              <div className="flex flex-wrap items-center gap-2.5">
                {sub.status === 'Submitted' && (
                  <button
                    onClick={() => handleStatusChange('Under Review')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold shadow-md transition-all"
                  >
                    <Clock className="w-4 h-4" /> Mark Under Review
                  </button>
                )}

                {['Submitted', 'Under Review'].includes(sub.status) && (
                  <>
                    <button
                      onClick={() => handleStatusChange('Approved')}
                      className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                    >
                      <Check className="w-4 h-4" /> Approve Submission
                    </button>
                    <button
                      onClick={() => handleStatusChange('Returned for Correction')}
                      className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                    >
                      <Undo2 className="w-4 h-4" /> Request Corrections
                    </button>
                    <button
                      onClick={() => handleStatusChange('Rejected')}
                      className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                    >
                      <X className="w-4 h-4" /> Reject Document
                    </button>
                  </>
                )}

                {['Approved', 'Rejected'].includes(sub.status) && (
                  <button
                    onClick={() => handleStatusChange('Archived')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                  >
                    <ShieldAlert className="w-4 h-4" /> Archive compliance record
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Review Comments / Activity timeline */}
        <div className="flex flex-col gap-6">
          {/* Admin forward / Assign reviewer */}
          {user?.role === 'admin' && (
            <div className="bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col gap-3">
              <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400">Compliance Routing</h3>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Assign Auditor / Reviewer</label>
                <div className="flex gap-2">
                  <select
                    value={selectedReviewerId}
                    onChange={(e) => setSelectedReviewerId(e.target.value)}
                    className="flex-1 text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-700 dark:text-slate-300"
                  >
                    <option value="">No Reviewer Assigned</option>
                    {reviewers.map(r => (
                      <option key={r.id} value={r.id}>{r.first_name} {r.last_name} ({r.role})</option>
                    ))}
                  </select>
                  <button
                    onClick={handleAssignReviewer}
                    className="px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all"
                  >
                    Assign
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Timeline comments history */}
          <div className="bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-5 rounded-2xl backdrop-blur-md flex flex-col gap-4">
            <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400 flex items-center gap-1">
              <MessageSquare className="w-4 h-4 text-indigo-400" /> Reviewer Notes ({sub.comments?.length || 0})
            </h3>

            {/* Comments list */}
            <div className="flex flex-col gap-3 max-h-[250px] overflow-y-auto pr-1">
              {!sub.comments || sub.comments.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No notes posted on this submission yet.</p>
              ) : (
                sub.comments.map((com: any) => (
                  <div key={com.id} className="p-3 bg-slate-100/50 dark:bg-white/2 rounded-xl flex flex-col gap-1 border border-slate-200/40 dark:border-white/2">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span className="font-semibold text-indigo-500 flex items-center gap-1">
                        <User className="w-3.5 h-3.5" /> {com.reviewer_name}
                      </span>
                      <span>{new Date(com.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium mt-0.5">{com.comment}</p>
                  </div>
                ))
              )}
            </div>

            {/* Post comment input */}
            {user?.role !== 'guest' && (
              <form onSubmit={handlePostComment} className="flex flex-col gap-2 pt-2 border-t border-slate-200 dark:border-white/5">
                <textarea
                  rows={2}
                  required
                  placeholder="Post a comment or correction instruction..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 placeholder-slate-400"
                />
                <button
                  type="submit"
                  disabled={postingComment}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white py-2 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md"
                >
                  {postingComment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <>Post Comment <Send className="w-3.5 h-3.5" /></>}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default SubmissionDetailPage;
