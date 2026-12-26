import React from 'react';
import { Sparkles, X, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface ToastLeadData {
  id: string;
  name: string;
  email: string;
  phone: string;
  qualification?: string;
  intakePlanning?: string;
  country?: string;
}

interface LeadNotificationToastProps {
  lead: ToastLeadData | null;
  onClose: () => void;
}

export const LeadNotificationToast: React.FC<LeadNotificationToastProps> = ({ lead, onClose }) => {
  const navigate = useNavigate();

  if (!lead) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-indigo-500/30 p-4.5 overflow-hidden relative group">
        {/* Glowing gradient indicator bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-blue-500 to-indigo-500 animate-pulse" />

        <div className="flex items-start gap-3.5">
          {/* Bell / Lead Icon avatar */}
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-5 h-5 text-amber-300 animate-bounce" />
          </div>

          <div className="flex-1 min-w-0 pr-6">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                New Prospect Alert
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Just Now</span>
            </div>

            <h4 className="font-bold text-white text-sm mt-1 truncate">
              {lead.name}
            </h4>

            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
              New prospective student submitted the France Study Lead Form.
            </p>

            {lead.qualification && (
              <div className="mt-2 text-[11px] text-slate-300 flex flex-wrap gap-1.5">
                <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700 capitalize">
                  🎓 {lead.qualification.replace(/_/g, ' ')}
                </span>
                {lead.intakePlanning && (
                  <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700 capitalize text-emerald-300">
                    📅 {lead.intakePlanning.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            )}

            <div className="mt-3.5 flex items-center gap-2">
              <button
                onClick={() => {
                  onClose();
                  navigate('/admin/google-forms');
                }}
                className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5 transition-all"
              >
                Review & Convert <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onClose}
                className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
