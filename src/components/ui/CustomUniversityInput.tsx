import React, { useState, useRef, useEffect, useMemo } from 'react';
import { School, Check, ChevronDown, Sparkles, History, Bookmark, X } from 'lucide-react';
import type { University } from '../../types';

interface CustomUniversityInputProps {
  value: string;
  onChange: (universityName: string, universityId?: string) => void;
  country?: string;
  universities?: University[];
  placeholder?: string;
  required?: boolean;
}

const STORAGE_KEY = 'i3_saved_universities';

export const CustomUniversityInput: React.FC<CustomUniversityInputProps> = ({
  value,
  onChange,
  country = '',
  universities = [],
  placeholder = 'Type custom university name or select below...',
  required = true
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [savedUniversities, setSavedUniversities] = useState<string[]>([]);

  // Load remembered universities from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedUniversities(parsed.filter((item: any) => typeof item === 'string' && item.trim().length > 0));
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Save university to history
  const rememberUniversity = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length < 2) return;
    try {
      const updated = [trimmed, ...savedUniversities.filter(u => u.toLowerCase() !== trimmed.toLowerCase())].slice(0, 40);
      setSavedUniversities(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  };

  // Remove single university from saved list
  const removeSavedUniversity = (e: React.MouseEvent, nameToRemove: string) => {
    e.stopPropagation();
    try {
      const updated = savedUniversities.filter(u => u.toLowerCase() !== nameToRemove.toLowerCase());
      setSavedUniversities(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        // Remember on blur if user typed a name
        if (value && value.trim().length > 2) {
          rememberUniversity(value.trim());
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [value, savedUniversities]);

  const term = (value || '').toLowerCase().trim();

  // Filter saved universities
  const filteredSaved = useMemo(() => {
    if (!savedUniversities || savedUniversities.length === 0) return [];
    if (!term) return savedUniversities;
    return savedUniversities
      .filter(name => name.toLowerCase().includes(term))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(term);
        const bStarts = b.toLowerCase().startsWith(term);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return a.localeCompare(b);
      });
  }, [savedUniversities, term]);

  // Filter partner universities (ranked by country first)
  const suggestions = useMemo(() => {
    if (!universities || universities.length === 0) return [];
    return universities.filter(u => {
      const matchCountry = !country || u.country.toLowerCase() === country.toLowerCase();
      const matchText = !term || u.name.toLowerCase().includes(term) || u.country.toLowerCase().includes(term);
      return matchCountry && matchText;
    });
  }, [universities, country, term]);

  const handleSelect = (name: string, uniId?: string) => {
    onChange(name, uniId);
    rememberUniversity(name);
    setIsOpen(false);
  };

  const handleTextChange = (text: string) => {
    const matchingUni = universities.find(u => u.name.toLowerCase() === text.toLowerCase());
    onChange(text, matchingUni ? matchingUni.id : '');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (value && value.trim()) {
        rememberUniversity(value.trim());
        setIsOpen(false);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <School className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => handleTextChange(e.target.value)}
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
          
          {/* Section 1: Saved / Previously Used Universities */}
          {filteredSaved.length > 0 && (
            <div>
              <div className="px-3 py-1.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between text-[10px] text-indigo-700 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Bookmark className="w-3 h-3 text-indigo-600 fill-indigo-600" />
                  Saved & Previous Universities
                </span>
                <span className="text-[9px] text-indigo-500 font-normal">Auto-saved</span>
              </div>
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100">
                {filteredSaved.map((savedName, idx) => {
                  const isSelected = (value || '').toLowerCase() === savedName.toLowerCase();
                  return (
                    <div
                      key={`saved-${idx}`}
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
                          onClick={(e) => removeSavedUniversity(e, savedName)}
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

          {/* Section 2: Partner Universities suggestions */}
          {suggestions.length > 0 && (
            <div>
              <div className="px-3 py-1.5 bg-slate-50 border-y border-slate-100 flex items-center justify-between text-[10px] text-slate-600 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-500 fill-amber-500" />
                  Partner Universities {country ? `(${country})` : ''}
                </span>
                <span className="text-[9px] text-slate-400 font-normal">Click to autofill</span>
              </div>
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-50">
                {suggestions.map((uni) => {
                  const isSelected = (value || '').toLowerCase() === uni.name.toLowerCase();
                  return (
                    <button
                      key={uni.id}
                      type="button"
                      onClick={() => handleSelect(uni.name, uni.id)}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left transition-colors cursor-pointer text-xs ${
                        isSelected ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="truncate pr-2">
                        <p className="truncate font-medium">{uni.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{uni.country} • {uni.city}</p>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer hint */}
          <div className="p-2 bg-slate-50/80 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
            <span>✨ Type any custom name — saved automatically for next time.</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomUniversityInput;
