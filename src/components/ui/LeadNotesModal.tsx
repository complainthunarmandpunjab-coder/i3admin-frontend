import React, { useState, useRef, useEffect } from 'react';
import { Modal } from './Modal';
import {
  Send,
  User,
  MessageSquare,
  Phone,
  Mail,
  GraduationCap,
  Clock
} from 'lucide-react';
import { WhatsAppButton } from './WhatsAppButton';
import type { Lead } from '../../types';

interface LeadNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onAddNote: (leadId: string, noteText: string) => Promise<void>;
}

export const LeadNotesModal: React.FC<LeadNotesModalProps> = ({
  isOpen,
  onClose,
  lead,
  onAddNote
}) => {
  const [noteContent, setNoteContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const notes = Array.isArray(lead?.notes) ? lead!.notes : [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(scrollToBottom, 100);
    }
  }, [isOpen, notes.length]);

  if (!lead) return null;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = noteContent.trim();
    if (!text || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await onAddNote(lead.id, text);
      setNoteContent('');
      setTimeout(scrollToBottom, 80);
    } catch (err: any) {
      alert(`Unable to save counseling note: ${err.message || 'Error occurred'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Counseling Notes & Chat: ${lead.name || 'Student'}`}
    >
      <div className="flex flex-col h-[520px] max-h-[75vh] -mx-4 -my-4">
        {/* Top Header Student Profile Info */}
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-blue-400 flex items-center justify-center font-bold text-white text-base shadow-sm">
              {(lead.name || 'S').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-white">{lead.name || 'Anonymous Student'}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {lead.status || 'New'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-300 mt-0.5 flex-wrap">
                {lead.phone && (
                  <span className="flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3 text-slate-400" /> {lead.phone}
                  </span>
                )}
                {lead.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" /> {lead.email}
                  </span>
                )}
                {lead.qualification && (
                  <span className="flex items-center gap-1 capitalize">
                    <GraduationCap className="w-3 h-3 text-indigo-300" /> {String(lead.qualification).replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {lead.phone && (
              <WhatsAppButton
                phone={lead.phone}
                name={lead.name}
                size="sm"
                variant="full"
              />
            )}
          </div>
        </div>

        {/* Chat / Notes Stream Body */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-100/70 space-y-3">
          {notes.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center mb-2">
                <MessageSquare className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm font-medium text-slate-600">No counseling notes recorded yet</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Enter discussion notes or follow-up details in the box below and click Send.
              </p>
            </div>
          ) : (
            notes.map((item, index) => {
              const isAuto = item.authorName?.toLowerCase().includes('google') || item.authorName?.toLowerCase().includes('automation');

              return (
                <div
                  key={item.id || index}
                  className={`flex flex-col ${isAuto ? 'items-center my-2' : 'items-end'}`}
                >
                  {isAuto ? (
                    <div className="bg-slate-200/90 text-slate-600 px-3 py-1.5 rounded-lg text-[11px] max-w-md text-center border border-slate-300 shadow-2xs">
                      <span className="font-semibold block text-[10px] text-slate-500 uppercase tracking-wide">
                        {item.authorName} • {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'System'}
                      </span>
                      <p className="mt-0.5">{item.content}</p>
                    </div>
                  ) : (
                    <div className="max-w-[85%] bg-white rounded-2xl rounded-tr-xs p-3 shadow-xs border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between gap-3 text-[11px] border-b border-slate-100 pb-1">
                        <span className="font-semibold text-indigo-700 flex items-center gap-1">
                          <User className="w-3 h-3 text-indigo-500" />
                          {item.authorName || 'Counselor'}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-0.5 font-mono">
                          <Clock className="w-2.5 h-2.5" />
                          {item.createdAt ? new Date(item.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Now'}
                        </span>
                      </div>
                      <p className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap break-words">
                        {item.content}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Message / Note Input Bar (Chat Style) */}
        <div className="p-3 bg-white border-t border-slate-200 shrink-0">
          <form onSubmit={handleSend} className="flex items-end gap-2">
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type candidate counseling notes or discussion summary here... (Press Enter to Send)"
              rows={2}
              disabled={isSubmitting}
              className="flex-1 text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-hidden resize-none leading-relaxed bg-slate-50 focus:bg-white transition-colors"
            />
            <button
              type="submit"
              disabled={isSubmitting || !noteContent.trim()}
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Sending...' : 'Send'}</span>
            </button>
          </form>
        </div>
      </div>
    </Modal>
  );
};
