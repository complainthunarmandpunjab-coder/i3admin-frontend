import React, { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { 
  MessageSquareText, 
  History, 
  ArrowRight, 
  Clock, 
  User, 
  Sparkles,
  Calendar
} from 'lucide-react';
import type { Lead, LeadStatus } from '../../types';

interface StatusChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  newStatus: LeadStatus | null;
  onConfirm: (leadId: string, status: LeadStatus, note: string) => Promise<void>;
}

export const StatusChangeModal: React.FC<StatusChangeModalProps> = ({
  isOpen,
  onClose,
  lead,
  newStatus,
  onConfirm
}) => {
  const [activeTab, setActiveTab] = useState<'new_note' | 'history'>('new_note');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!lead || !newStatus) return null;

  const quickTemplates = [
    'Student contacted on phone call. Interested in upcoming intake.',
    'Chatted on WhatsApp. Requested university brochure and requirements.',
    'Call not answered / busy. Scheduled follow-up for tomorrow.',
    'Documents collected. Ready for eligibility assessment.',
    'Discussed fee structure & visa process. Student is considering options.'
  ];

  const handleApplyTemplate = (tmpl: string) => {
    setNote(prev => (prev ? `${prev}\n${tmpl}` : tmpl));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      alert('Please enter discussion details or reason for this status change.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onConfirm(lead.id, newStatus, note.trim());
      setNote('');
      onClose();
    } catch (err: any) {
      alert(`Failed to update status: ${err.message || 'Error occurred'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (st: string) => {
    switch (st) {
      case 'New': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Contacted': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Follow-up': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Interested': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Qualified': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Application Started': return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      case 'Converted': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Lost': return 'bg-rose-100 text-rose-800 border-rose-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const allNotes = lead.notes || [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Lead Status Update & Counseling Logs">
      <div className="space-y-4 text-xs">
        {/* Status transition header bar */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-3.5 rounded-xl text-white shadow-sm flex items-center justify-between">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">Student Lead</span>
            <span className="font-bold text-white text-sm">{lead.name || 'Student Prospect'}</span>
            <div className="text-slate-300 font-mono text-[11px] mt-0.5">{lead.phone || '-'}</div>
          </div>

          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 backdrop-blur-xs">
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusColor(lead.status)}`}>
              {lead.status}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-white/70" />
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ring-2 ring-emerald-400/50 shadow-xs ${getStatusColor(newStatus)}`}>
              {newStatus}
            </span>
          </div>
        </div>

        {/* Tab Navigation (New Note vs Complete History) */}
        <div className="flex border-b border-slate-200 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('new_note')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'new_note'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-md'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>Write Discussion Note</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all cursor-pointer relative ${
              activeTab === 'history'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-md'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Notes History</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
              {allNotes.length}
            </span>
          </button>
        </div>

        {/* TAB 1: WRITE NEW NOTE */}
        {activeTab === 'new_note' && (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-800 flex items-center gap-1">
                  <span>Counseling Conversation / Reason</span>
                  <span className="text-rose-500">*</span>
                </label>
                <span className="text-[10px] text-slate-400">Required for audit & consultant tracking</span>
              </div>
              <textarea
                required
                autoFocus
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Summarize candidate discussion (e.g. Call attended, confirmed September intake, awaiting IELTS results, documents scheduled for submission...)"
                className="w-full text-xs p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden leading-relaxed placeholder:text-slate-400"
              />
            </div>

            {/* Quick 1-Click Templates */}
            <div>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1.5">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>Quick Discussion Templates (Click to fill):</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {quickTemplates.map((tmpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyTemplate(tmpl)}
                    className="text-[10px] px-2 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 rounded border border-slate-200 transition-colors text-left"
                  >
                    + {tmpl}
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Note Highlight if available */}
            {allNotes.length > 0 && (
              <div className="bg-amber-50/60 border border-amber-200/80 rounded-lg p-2.5 flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-slate-700">
                  <span className="font-semibold text-slate-900">Last Note ({allNotes[allNotes.length - 1].authorName}): </span>
                  <span className="text-slate-600 italic">"{allNotes[allNotes.length - 1].content}"</span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmitting || !note.trim()}>
                {isSubmitting ? 'Saving Log...' : 'Save Note & Confirm Status'}
              </Button>
            </div>
          </form>
        )}

        {/* TAB 2: DETAILED NOTES & HISTORY TIMELINE */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            {allNotes.length > 0 ? (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {allNotes.slice().reverse().map((n, i) => (
                  <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-200 hover:border-slate-300 transition-colors">
                    <div className="flex items-center justify-between text-[11px] pb-1.5 border-b border-slate-200/70 mb-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <User className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{n.authorName || 'Counselor'}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Calendar className="w-3 h-3" />
                        <span>{n.createdAt ? new Date(n.createdAt).toLocaleString() : 'N/A'}</span>
                      </div>
                    </div>

                    <p className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap font-sans">
                      {n.content}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                <History className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                <p className="text-slate-500 font-medium">No previous history notes found.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Switch to "Write Discussion Note" tab to add the first log.</p>
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span className="text-[11px] text-slate-400">Total {allNotes.length} recorded discussions</span>
              <Button type="button" variant="outline" onClick={() => setActiveTab('new_note')}>
                Back to Write Note
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
