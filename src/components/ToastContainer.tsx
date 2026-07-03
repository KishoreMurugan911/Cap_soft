import React from 'react';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useAuth();

  if (toasts.length === 0) return null;

  return (
    <div id="toast-container" className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      {toasts.map(t => {
        const isSuccess = t.type === 'success';
        const isError = t.type === 'error';
        
        return (
          <div
            key={t.id}
            id={`toast-${t.id}`}
            className={`flex items-start gap-3 p-4 rounded-xl border backdrop-blur-lg shadow-xl transition-all duration-300 animate-slide-in
              ${isSuccess 
                ? 'bg-green-500/10 border-green-500/20 text-green-400' 
                : isError 
                  ? 'bg-red-500/10 border-red-500/20 text-red-400' 
                  : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
              }`}
          >
            <div className="mt-0.5 shrink-0">
              {isSuccess && <CheckCircle className="w-5 h-5 text-green-400" />}
              {isError && <AlertTriangle className="w-5 h-5 text-red-400" />}
              {!isSuccess && !isError && <Info className="w-5 h-5 text-indigo-400" />}
            </div>
            
            <div className="flex-1 text-sm font-medium">{t.text}</div>
            
            <button
              onClick={() => removeToast(t.id)}
              className="shrink-0 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
