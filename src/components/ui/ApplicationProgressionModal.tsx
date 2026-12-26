import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import {
  FileText,
  Send,
  Search,
  CheckCircle2,
  GraduationCap,
  CreditCard,
  Plane,
  Building,
  XCircle,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import type { ApplicationStatus } from '../../types';

export interface ApplicationProgressionModalProps {
  isOpen: boolean;
  onClose: () => void;
  applicationId: string;
  studentName: string;
  currentStatus: string;
  universityName?: string;
  country?: string;
  onUpdateStatus: (newStatus: ApplicationStatus, remarks?: string) => Promise<void>;
}

interface ProgressionStage {
  status: ApplicationStatus;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const STAGES: ProgressionStage[] = [
  {
    status: 'Submitted',
    label: 'Application Submitted',
    description: 'Application sent to university admissions portal',
    icon: <Send className="w-4 h-4" />,
    color: 'text-blue-600 bg-blue-50 border-blue-200'
  },
  {
    status: 'Under Review',
    label: 'Documents Under Review',
    description: 'Admissions committee evaluating academic credentials',
    icon: <Search className="w-4 h-4" />,
    color: 'text-amber-600 bg-amber-50 border-amber-200'
  },
  {
    status: 'Conditional Offer',
    label: 'Conditional Offer Issued',
    description: 'Offer letter received with prerequisite conditions',
    icon: <FileText className="w-4 h-4" />,
    color: 'text-purple-600 bg-purple-50 border-purple-200'
  },
  {
    status: 'Unconditional Offer',
    label: 'Unconditional Acceptance',
    description: 'Firm acceptance letter received with no pending conditions',
    icon: <GraduationCap className="w-4 h-4" />,
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200'
  },
  {
    status: 'Visa Processing',
    label: 'Fee Paid & Visa File Lodged',
    description: 'Tuition deposit paid, CAS / I-20 received, Embassy file lodged',
    icon: <CreditCard className="w-4 h-4" />,
    color: 'text-cyan-600 bg-cyan-50 border-cyan-200'
  },
  {
    status: 'Visa Approved',
    label: 'Visa Approved / Granted',
    description: 'Embassy approved student visa, ready to travel',
    icon: <Plane className="w-4 h-4" />,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200'
  },
  {
    status: 'Completed',
    label: 'Enrolled at Campus',
    description: 'Student successfully arrived and enrolled at university',
    icon: <Building className="w-4 h-4" />,
    color: 'text-teal-600 bg-teal-50 border-teal-200'
  },
  {
    status: 'Visa Rejected',
    label: 'Visa / App Rejected',
    description: 'Application or visa declined',
    icon: <XCircle className="w-4 h-4" />,
    color: 'text-rose-600 bg-rose-50 border-rose-200'
  },
  {
    status: 'Withdrawn',
    label: 'Withdrawn / Cancelled',
    description: 'Student cancelled application process',
    icon: <AlertTriangle className="w-4 h-4" />,
    color: 'text-slate-600 bg-slate-50 border-slate-200'
  }
];

export const ApplicationProgressionModal: React.FC<ApplicationProgressionModalProps> = ({
  isOpen,
  onClose,
  applicationId,
  studentName,
  currentStatus,
  universityName = '',
  country = '',
  onUpdateStatus
}) => {
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus>('Under Review');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (currentStatus) {
      // Normalize status to match stage
      const matching = STAGES.find(
        s => s.status.toLowerCase().replace(/\s+/g, '_') === currentStatus.toLowerCase().replace(/\s+/g, '_')
      );
      if (matching) {
        setSelectedStatus(matching.status);
      } else {
        setSelectedStatus(currentStatus as ApplicationStatus);
      }
    }
  }, [currentStatus, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onUpdateStatus(selectedStatus, remarks);
      onClose();
    } catch {
      /* handled in parent */
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Update Application Level — ${studentName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Application Header Info */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded border border-blue-200">
                {applicationId}
              </span>
              <span className="font-bold text-slate-900 text-sm">{studentName}</span>
            </div>
            {(universityName || country) && (
              <p className="text-[11px] text-slate-500 mt-1">
                {universityName} {country ? `• ${country}` : ''}
              </p>
            )}
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block">Current Status</span>
            <span className="font-bold text-slate-800 text-xs">{currentStatus}</span>
          </div>
        </div>

        {/* Level Progression Stepper Grid */}
        <div>
          <label className="block font-semibold text-slate-700 mb-2">
            Select Application Progression Level *
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
            {STAGES.map((stage) => {
              const isSelected = selectedStatus === stage.status;
              return (
                <div
                  key={stage.status}
                  onClick={() => setSelectedStatus(stage.status)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-2.5 ${
                    isSelected
                      ? 'bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${stage.color}`}>
                    {stage.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className={`font-bold text-xs truncate ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                        {stage.label}
                      </p>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{stage.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Remarks / Milestone Notes */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Progression Remarks / Internal Notes (Optional)
          </label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. CAS letter issued by admissions office, visa interview scheduled for next Monday..."
            className="w-full px-3 py-2 border rounded-xl text-xs bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 h-20"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Admin, Consultant & Agent will immediately see the updated stage.</span>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Update Level
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default ApplicationProgressionModal;
