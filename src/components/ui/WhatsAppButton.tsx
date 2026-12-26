import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, ExternalLink, Smartphone, Globe, ChevronDown, Send, Sparkles } from 'lucide-react';
import { formatWhatsAppNumber, openWhatsApp } from '../../utils/whatsapp';

interface WhatsAppButtonProps {
  phone?: string;
  name?: string;
  country?: string;
  size?: 'sm' | 'md';
  variant?: 'compact' | 'full';
  defaultMessage?: string;
}

export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({
  phone,
  name,
  country,
  size = 'sm',
  variant = 'compact',
  defaultMessage
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'templates' | 'modes'>('templates');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const cleanNumber = formatWhatsAppNumber(phone);
  const studentName = name || 'Student';
  const targetCountry = country || 'Study Abroad';

  const defaultGreeting =
    defaultMessage ||
    `Hello ${studentName}! This is i3 Global Education. We received your application inquiry regarding ${targetCountry}. How can we assist you today?`;

  const templates = [
    {
      id: 'greeting',
      title: '👋 Welcome / First Contact',
      preview: 'Hello! Regarding your inquiry...',
      message: `Assalam o Alaikum ${studentName}! I am your dedicated study advisor from i3 Global Education. We received your inquiry regarding studying in ${targetCountry}. When is a good time for a quick 2-minute call to discuss your admission and visa options?`
    },
    {
      id: 'docs',
      title: '📑 Document Request',
      preview: 'Please share your CV & degrees...',
      message: `Dear ${studentName}, to assess your profile for ${targetCountry} top universities and scholarships, please share clear PDF copies of:\n1. Matric / O-Level & Inter / A-Level results\n2. Bachelor Transcript & Degree (if applicable)\n3. Updated CV / Resume\n4. Passport front page\nWe will review your documents for free and share the best matching university list!`
    },
    {
      id: 'followup',
      title: '⏰ Follow-up Check',
      preview: 'Checking in on your application...',
      message: `Hello ${studentName}, hope you are doing well! Following up on our previous discussion about your study plans for ${targetCountry}. Deadlines for upcoming intakes are approaching soon. Have you had a chance to decide or do you have any questions?`
    },
    {
      id: 'appointment',
      title: '🏢 Office / Zoom Consultation',
      preview: 'Schedule 1-on-1 counseling...',
      message: `Dear ${studentName}, would you like to schedule a 1-on-1 physical counseling session at our i3 Global office or a Zoom meeting with our senior counselor to finalize your study options? Let us know your preferred day and time!`
    }
  ];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!cleanNumber) {
    return <span className="text-slate-400 text-xs italic">No WhatsApp number</span>;
  }

  const handleQuickClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    openWhatsApp(cleanNumber, defaultGreeting, 'universal');
  };

  const handleSendTemplate = (e: React.MouseEvent, msgText: string) => {
    e.stopPropagation();
    openWhatsApp(cleanNumber, msgText, 'universal');
    setDropdownOpen(false);
  };

  const handleOpenMode = (e: React.MouseEvent, mode: 'web' | 'app') => {
    e.stopPropagation();
    openWhatsApp(cleanNumber, defaultGreeting, mode);
    setDropdownOpen(false);
  };

  return (
    <div className="relative inline-flex items-center" ref={dropdownRef}>
      <div className="inline-flex rounded-lg shadow-2xs border border-emerald-500 overflow-hidden bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 transition-all">
        <button
          type="button"
          onClick={handleQuickClick}
          title={`Chat with ${studentName} on WhatsApp (${cleanNumber})`}
          className={`flex items-center gap-1.5 font-semibold hover:bg-black/10 transition-colors ${
            size === 'sm' ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
          }`}
        >
          <MessageSquare className={size === 'sm' ? 'w-3 h-3 fill-white/20' : 'w-3.5 h-3.5 fill-white/20'} />
          <span>{variant === 'full' ? 'WhatsApp' : 'WA'}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDropdownOpen(!dropdownOpen);
          }}
          title="Open WhatsApp Templates & Options"
          className={`border-l border-white/20 hover:bg-black/15 transition-colors flex items-center justify-center ${
            size === 'sm' ? 'px-1.5 py-1' : 'px-2 py-1.5'
          }`}
        >
          <ChevronDown className={`w-3 h-3 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {dropdownOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 text-slate-800 text-xs overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="bg-slate-900 text-white p-3 flex items-center justify-between">
            <div>
              <div className="font-bold flex items-center gap-1.5 text-xs">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>WhatsApp with {studentName}</span>
              </div>
              <div className="text-[10px] text-slate-300 font-mono mt-0.5">+{cleanNumber}</div>
            </div>
            
            <div className="flex bg-slate-800 rounded-lg p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setActiveTab('templates')}
                className={`px-2 py-0.5 rounded-md font-medium transition-colors ${activeTab === 'templates' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Templates
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('modes')}
                className={`px-2 py-0.5 rounded-md font-medium transition-colors ${activeTab === 'modes' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                App/Web
              </button>
            </div>
          </div>

          {activeTab === 'templates' ? (
            <div className="p-2 space-y-1.5 max-h-72 overflow-y-auto">
              <div className="text-[10px] uppercase font-bold text-slate-400 px-1 tracking-wider">
                1-Click Quick Templates
              </div>

              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={(e) => handleSendTemplate(e, tpl.message)}
                  className="p-2 rounded-lg border border-slate-100 hover:border-emerald-200 bg-slate-50 hover:bg-emerald-50/60 cursor-pointer transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 group-hover:text-emerald-800">{tpl.title}</span>
                    <Send className="w-3 h-3 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{tpl.preview}</p>
                </div>
              ))}

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleQuickClick}
                  className="w-full text-center py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Open Blank Chat</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              <button
                type="button"
                onClick={(e) => handleOpenMode(e, 'app')}
                className="w-full text-left p-2.5 rounded-lg hover:bg-emerald-50 flex items-center gap-2.5 text-slate-700 hover:text-emerald-800 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold">WhatsApp Desktop / Phone App</div>
                  <div className="text-[10px] text-slate-400">Directly triggers Windows or Mobile WhatsApp</div>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => handleOpenMode(e, 'web')}
                className="w-full text-left p-2.5 rounded-lg hover:bg-blue-50 flex items-center gap-2.5 text-slate-700 hover:text-blue-800 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold">WhatsApp Web</div>
                  <div className="text-[10px] text-slate-400">Open in a new Google Chrome browser tab</div>
                </div>
              </button>

              <div className="border-t border-slate-100 pt-1 mt-1">
                <button
                  type="button"
                  onClick={handleQuickClick}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 hover:text-slate-900 rounded-md"
                >
                  <span>Direct Web Link (wa.me)</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
