import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { uploadToStorage, deleteFromStorage } from '../lib/supabaseStorage';
import { 
  ArrowLeft, UploadCloud, X, File, FileText, CheckCircle, 
  Loader2, Sparkles, HelpCircle, Eye, AlertCircle
} from 'lucide-react';

export const SubmissionFormPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user, addToast } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Form fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Infrastructure');
  const [department, setDepartment] = useState('IT Operations');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [description, setDescription] = useState('');
  const [remarks, setRemarks] = useState('');

  // Attachments State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);

  // Preview Mode Toggle
  const [previewMode, setPreviewMode] = useState(false);

  // Load existing submission if editing
  useEffect(() => {
    if (isEdit) {
      const loadSubmission = async () => {
        try {
          setLoading(true);
          const res = await axios.get(`/api/submissions/${id}`);
          const sub = res.data;
          
          if (sub.status !== 'Draft' && sub.status !== 'Returned for Correction') {
            addToast('Only drafts or returned submissions can be edited.', 'error');
            navigate('/submissions');
            return;
          }

          setTitle(sub.title || '');
          setCategory(sub.category || 'Infrastructure');
          setDepartment(sub.department || 'IT Operations');
          setPriority(sub.priority || 'medium');
          setDescription(sub.description || '');
          setRemarks(sub.remarks || '');
          
          if (sub.files && Array.isArray(sub.files)) {
            setAttachments(sub.files.map((f: any) => ({
              id: f.id,
              name: f.file_name,
              size: f.file_size,
              type: f.file_type,
              progress: 100,
              uploaded: true,
              path: f.file_path
            })));
          }
        } catch (err) {
          addToast('Failed to load submission data.', 'error');
          navigate('/submissions');
        } finally {
          setLoading(false);
        }
      };
      loadSubmission();
    }
  }, [id, isEdit]);

  // Handle Drag events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Upload file directly to Supabase Storage, then register metadata via API
  const uploadFile = async (file: File) => {
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      addToast(`File ${file.name} is larger than the 50MB limit.`, 'error');
      return;
    }

    const tempId = `fil_temp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    setAttachments(prev => [...prev, { id: tempId, name: file.name, size: file.size, type: file.type, progress: 0, uploaded: false, path: '', storage_path: '' }]);

    // Simulate progress ticks while uploading
    const interval = setInterval(() => {
      setAttachments(prev => prev.map(f =>
        f.id === tempId ? { ...f, progress: Math.min(f.progress + 20, 90) } : f
      ));
    }, 200);

    try {
      // 1. Upload binary to Supabase Storage
      const result = await uploadToStorage(file, id);

      // 2. Register file metadata record via API
      const metaRes = await axios.post('/api/files', {
        file_name: result.file_name,
        file_path: result.file_path,
        file_size: result.file_size,
        file_type: result.file_type,
        submission_id: id || '',
      });

      clearInterval(interval);
      setAttachments(prev => prev.map(f =>
        f.id === tempId
          ? { ...f, progress: 100, uploaded: true, id: metaRes.data.id, path: result.file_path, storage_path: result.storage_path }
          : f
      ));
      addToast(`Uploaded ${file.name}`, 'success');
    } catch (err: any) {
      clearInterval(interval);
      setAttachments(prev => prev.filter(f => f.id !== tempId));
      addToast(`Failed to upload ${file.name}: ${err.message || 'Unknown error'}`, 'error');
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const filesArray = Array.from(e.dataTransfer.files) as File[];
      for (const file of filesArray) {
        await uploadFile(file);
      }
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const filesArray = Array.from(e.target.files) as File[];
      for (const file of filesArray) {
        await uploadFile(file);
      }
    }
  };

  const handleRemoveAttachment = async (fileId: string) => {
    const attachment = attachments.find(f => f.id === fileId);
    setAttachments(prev => prev.filter(f => f.id !== fileId));
    try {
      // Delete metadata record from DB
      const res = await axios.delete(`/api/files/${fileId}`);
      // Delete actual file from Supabase Storage
      const storagePath = attachment?.storage_path || res.data?.file_path;
      if (storagePath) {
        await deleteFromStorage(storagePath);
      }
      addToast('Attachment removed.', 'info');
    } catch (err) {
      // File may be a temp entry not yet committed — silently ignore
    }
  };

  const handleSave = async (status: 'Draft' | 'Submitted') => {
    if (!title || !description || !category || !department || !priority) {
      addToast('Please fill out all required fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const fileIds = attachments.map(f => f.id);
      const postData = {
        title,
        category,
        description,
        department,
        priority,
        remarks,
        status,
        file_ids: fileIds
      };

      if (isEdit) {
        await axios.put(`/api/submissions/${id}`, postData);
        addToast(`Submission successfully ${status === 'Draft' ? 'saved as Draft' : 'submitted'}.`, 'success');
      } else {
        await axios.post('/api/submissions', postData);
        addToast(`Submission successfully ${status === 'Draft' ? 'saved as Draft' : 'submitted'}.`, 'success');
      }
      navigate('/submissions');
    } catch (err) {
      addToast('An error occurred while storing the submission.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-4" />
        <p className="text-slate-400 text-xs">Retrieving submission details...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto">
      {/* Title Segment */}
      <div className="flex items-center gap-3">
        <button 
          onClick={() => navigate('/submissions')}
          className="p-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-xl hover:-translate-x-0.5 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {isEdit ? 'Edit Submission' : 'Create Submission'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
            Provide form categories, department, details and critical attachments under 50MB.
          </p>
        </div>
      </div>

      {/* Preview Mode Toggle */}
      <div className="flex justify-end gap-2">
        <button
          onClick={() => setPreviewMode(!previewMode)}
          className={`flex items-center gap-1.5 px-4 py-2 border rounded-xl text-xs font-semibold transition-all
            ${previewMode 
              ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold' 
              : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
        >
          <Eye className="w-4 h-4" /> {previewMode ? 'Exit Preview' : 'Preview Submission'}
        </button>
      </div>

      {previewMode ? (
        /* Preview Template View */
        <div className="bg-white/60 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-8 rounded-2xl backdrop-blur-md shadow-lg flex flex-col gap-6 animate-fade-in">
          <div className="border-b border-slate-200 dark:border-white/5 pb-4">
            <span className="text-[10px] uppercase tracking-widest font-bold bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 px-2.5 py-1 rounded">
              {category}
            </span>
            <h2 className="text-2xl font-bold mt-2.5">{title || 'Untitled Document'}</h2>
            <p className="text-xs text-slate-400 mt-1">Prepared by: {user?.first_name} {user?.last_name} ({user?.organization})</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
            <div>
              <p className="text-slate-400 font-semibold mb-0.5">Department</p>
              <p className="font-medium text-slate-700 dark:text-slate-200">{department}</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold mb-0.5">Priority Classification</p>
              <p className="font-semibold text-slate-700 dark:text-slate-200 uppercase">{priority}</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold mb-0.5">Estimated Submission Date</p>
              <p className="font-medium text-slate-700 dark:text-slate-200">{new Date().toLocaleDateString()}</p>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-2">Description / Scope Details</h4>
            <div className="p-4 bg-slate-100/50 dark:bg-white/2 rounded-xl text-xs leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {description || 'No description provided.'}
            </div>
          </div>

          {remarks && (
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-2">Remarks / Notes</h4>
              <p className="text-xs italic text-slate-600 dark:text-slate-300 bg-amber-500/5 p-3 rounded-xl border border-amber-500/10">{remarks}</p>
            </div>
          )}

          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3">Linked Attachments ({attachments.length})</h4>
            {attachments.length === 0 ? (
              <p className="text-xs text-slate-500">No documents uploaded.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {attachments.map(file => (
                  <div key={file.id} className="p-3 bg-slate-100/30 dark:bg-white/2 border border-slate-200/50 dark:border-white/5 rounded-xl flex items-center gap-3">
                    <FileText className="w-5 h-5 text-indigo-400 shrink-0" />
                    <div className="flex-1 overflow-hidden">
                      <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200">{file.name}</p>
                      <p className="text-[10px] text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Real Editable Form View */
        <div className="bg-white/60 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 md:p-8 rounded-2xl backdrop-blur-md shadow-lg flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Title field */}
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Submission Title <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. FY26 IT Infrastructure Cloud Migration Proposal"
                className="w-full text-xs p-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-100" 
              />
            </div>

            {/* Category Drop */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Submission Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs p-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-700 dark:text-slate-300"
              >
                <option value="Infrastructure">Infrastructure</option>
                <option value="Compliance">Compliance</option>
                <option value="Marketing">Marketing</option>
                <option value="Technical">Technical</option>
                <option value="Security">Security</option>
                <option value="Finance">Finance</option>
              </select>
            </div>

            {/* Department field */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Department Name</label>
              <input 
                type="text" 
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. IT Operations"
                className="w-full text-xs p-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-100" 
              />
            </div>

            {/* Priority Select */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Urgency / Priority</label>
              <div className="grid grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'critical'] as const).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`p-2 rounded-xl text-[10px] font-bold border capitalize transition-all
                      ${priority === p 
                        ? 'bg-indigo-500/15 border-indigo-500 text-indigo-600 dark:text-indigo-400' 
                        : 'bg-slate-100 dark:bg-white/2 border-slate-200 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-white/5 text-slate-500'
                      }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Description area */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Submission Description / Scope <span className="text-red-500">*</span></label>
            <textarea 
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a detailed overview of the submission, milestones, goals, and technical requisites..."
              className="w-full text-xs p-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-100" 
            />
          </div>

          {/* Remarks input */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Remarks / Remarks</label>
            <input 
              type="text" 
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add any internal metadata or additional comments..."
              className="w-full text-xs p-3 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-100" 
            />
          </div>

          {/* Document drag & drop upload component */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Upload Compliance Attachments (PDF, Word, Excel, JPG, PNG, ZIP - Max 50MB)</label>
            
            <div 
              id="file-drop-zone"
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors backdrop-blur-md
                ${dragActive 
                  ? 'border-indigo-500 bg-indigo-500/10' 
                  : 'border-slate-200 dark:border-white/10 bg-slate-100/50 dark:bg-white/2 hover:bg-slate-200/50 dark:hover:bg-white/5'
                }`}
            >
              <input 
                ref={fileInputRef}
                type="file" 
                multiple
                className="hidden"
                onChange={handleFileInputChange}
                accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.zip"
              />
              <UploadCloud className="w-8 h-8 text-indigo-400 animate-bounce" />
              <p className="text-xs font-semibold">Drag & Drop files here, or <span className="text-indigo-500 underline">browse your device</span></p>
              <p className="text-[10px] text-slate-400">Supported formats: PDF, DOCX, XLSX, JPEG, PNG, ZIP. Max file size: 50MB.</p>
            </div>

            {/* Uploaded attachments progress & details */}
            {attachments.length > 0 && (
              <div className="flex flex-col gap-2 mt-4">
                {attachments.map(file => (
                  <div key={file.id} className="p-3 bg-slate-100/40 dark:bg-white/2 border border-slate-200/50 dark:border-white/5 rounded-xl flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <File className="w-4 h-4 text-indigo-400 shrink-0" />
                      <div className="overflow-hidden">
                        <p className="text-xs font-semibold truncate text-slate-700 dark:text-slate-200">{file.name}</p>
                        <p className="text-[10px] text-slate-400">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {file.progress < 100 ? (
                        <div className="w-24 bg-slate-200 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-indigo-500 h-full transition-all duration-150" style={{ width: `${file.progress}%` }}></div>
                        </div>
                      ) : (
                        <span className="text-[10px] text-green-500 font-semibold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Uploaded
                        </span>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleRemoveAttachment(file.id); }}
                        className="text-slate-400 hover:text-red-500 p-1 rounded-md transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions Save vs Submit */}
          <div className="border-t border-slate-200 dark:border-white/5 pt-6 flex flex-wrap items-center justify-between gap-4">
            <button 
              type="button" 
              onClick={() => navigate('/submissions')}
              className="px-4 py-2 bg-slate-200 dark:bg-white/5 hover:bg-slate-300 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-all"
            >
              Cancel
            </button>

            <div className="flex items-center gap-3">
              <button 
                type="button" 
                disabled={submitting}
                onClick={() => handleSave('Draft')}
                className="px-5 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save as Draft'}
              </button>
              
              <button 
                type="button" 
                disabled={submitting}
                onClick={() => handleSave('Submitted')}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-1.5"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Submit Form'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default SubmissionFormPage;
