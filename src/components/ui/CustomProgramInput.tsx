import React, { useState, useRef, useEffect, useMemo } from 'react';
import { GraduationCap, Check, ChevronDown, Sparkles, Bookmark, History, X } from 'lucide-react';

interface CustomProgramInputProps {
  value: string;
  onChange: (programName: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
}

const STORAGE_KEY = 'i3_saved_programs';

const PRESET_PROGRAMS: string[] = [
  'MSc Data Science & Artificial Intelligence',
  'MSc Advanced Computer Science',
  'Master of Business Administration (MBA)',
  'MSc International Business Management',
  'MSc Finance & Investment Banking',
  'BSc Computer Science (Hons)',
  'Bachelor of Business Administration (BBA)',
  'BSc Software Engineering',
  'Master of Public Health (MPH)',
  'LLM International Commercial Law',
  'MSc Cyber Security & Forensics',
  'MSc Project Management',
  'MSc Marketing & Brand Management',
  'BSc Accounting & Finance',
  'BSc Biomedical Science'
];

export const CustomProgramInput: React.FC<CustomProgramInputProps> = ({
  value,
  onChange,
  placeholder = 'Type course/program name or select below...',
  required = true,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [savedPrograms, setSavedPrograms] = useState<string[]>([]);

  // Load remembered programs from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedPrograms(parsed.filter((item: any) => typeof item === 'string' && item.trim().length > 0));
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Save program to persistent history
  const rememberProgram = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length < 2) return;
    try {
      const updated = [trimmed, ...savedPrograms.filter(p => p.toLowerCase() !== trimmed.toLowerCase())].slice(0, 50);
      setSavedPrograms(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  };

  // Remove single program from saved history
  const removeSavedProgram = (e: React.MouseEvent, nameToRemove: string) => {
    e.stopPropagation();
    try {
      const updated = savedPrograms.filter(p => p.toLowerCase() !== nameToRemove.toLowerCase());
      setSavedPrograms(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        if (value && value.trim().length > 2) {
          rememberProgram(value.trim());
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [value, savedPrograms]);

  const term = (value || '').toLowerCase().trim();

  // Filter saved programs
  const filteredSaved = useMemo(() => {
    if (!savedPrograms || savedPrograms.length === 0) return [];
    if (!term) return savedPrograms;
    return savedPrograms
      .filter(p => p.toLowerCase().includes(term))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(term);
        const bStarts = b.toLowerCase().startsWith(term);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return a.localeCompare(b);
      });
  }, [savedPrograms, term]);

  // Filter preset suggestions (excluding already saved)
  const filteredPresets = useMemo(() => {
    const savedLower = new Set(savedPrograms.map(p => p.toLowerCase()));
    const available = PRESET_PROGRAMS.filter(p => !savedLower.has(p.toLowerCase()));
    if (!term) return available;
    return available
      .filter(p => p.toLowerCase().includes(term))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(term);
        const bStarts = b.toLowerCase().startsWith(term);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return a.localeCompare(b);
      });
  }, [savedPrograms, term]);

  const handleSelect = (name: string) => {
    onChange(name);
    rememberProgram(name);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (value && value.trim()) {
        rememberProgram(value.trim());
        setIsOpen(false);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative">
        <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          required={required}
          className="w-full pl-9 pr-8 py-2 border rounded-lg text-xs bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium"
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Floating Dropdown / Autocomplete Panel */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-full bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          
          {/* Section 1: User's Previously Saved Programs */}
          {filteredSaved.length > 0 && (
            <div>
              <div className="px-3 py-1.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between text-[10px] text-indigo-700 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Bookmark className="w-3 h-3 text-indigo-600 fill-indigo-600" />
                  Saved & Previous Programs
                </span>
                <span className="text-[9px] text-indigo-500 font-normal">Auto-saved</span>
              </div>
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100">
                {filteredSaved.map((savedName, idx) => {
                  const isSelected = (value || '').toLowerCase() === savedName.toLowerCase();
                  return (
                    <div
                      key={`saved-prog-${idx}`}
                      onClick={() => handleSelect(savedName)}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left transition-colors cursor-pointer text-xs group ${
                        isSelected ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate pr-2">
                        <History className="w-3 h-3 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                        <span className="truncate">{savedName}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                        <button
                          type="button"
                          onClick={(e) => removeSavedProgram(e, savedName)}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-500 text-slate-400 transition-opacity"
                          title="Remove from saved history"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 2: Popular Academic Programs */}
          {filteredPresets.length > 0 && (
            <div>
              <div className="px-3 py-1.5 bg-slate-50 border-y border-slate-100 flex items-center justify-between text-[10px] text-slate-600 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-500 fill-amber-500" />
                  Popular Degree Programs
                </span>
                <span className="text-[9px] text-slate-400 font-normal">Click to autofill</span>
              </div>
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-50">
                {filteredPresets.map((presetName, idx) => {
                  const isSelected = (value || '').toLowerCase() === presetName.toLowerCase();
                  return (
                    <button
                      key={`preset-${idx}`}
                      type="button"
                      onClick={() => handleSelect(presetName)}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left transition-colors cursor-pointer text-xs ${
                        isSelected ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate font-medium">{presetName}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer hint */}
          <div className="p-2 bg-slate-50/80 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
            <span>✨ Type any custom course — saved automatically for next time.</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomProgramInput;

