import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, Globe } from 'lucide-react';

export interface CountryOption {
  name: string;
  code: string;
}

export const COUNTRIES_50: CountryOption[] = [
  { name: 'United Kingdom', code: 'gb' },
  { name: 'United States', code: 'us' },
  { name: 'Canada', code: 'ca' },
  { name: 'Australia', code: 'au' },
  { name: 'Germany', code: 'de' },
  { name: 'France', code: 'fr' },
  { name: 'Italy', code: 'it' },
  { name: 'Spain', code: 'es' },
  { name: 'Ireland', code: 'ie' },
  { name: 'Netherlands', code: 'nl' },
  { name: 'New Zealand', code: 'nz' },
  { name: 'Sweden', code: 'se' },
  { name: 'Finland', code: 'fi' },
  { name: 'Denmark', code: 'dk' },
  { name: 'Norway', code: 'no' },
  { name: 'Switzerland', code: 'ch' },
  { name: 'Austria', code: 'at' },
  { name: 'Belgium', code: 'be' },
  { name: 'Portugal', code: 'pt' },
  { name: 'Poland', code: 'pl' },
  { name: 'Czechia', code: 'cz' },
  { name: 'Hungary', code: 'hu' },
  { name: 'Japan', code: 'jp' },
  { name: 'South Korea', code: 'kr' },
  { name: 'China', code: 'cn' },
  { name: 'Singapore', code: 'sg' },
  { name: 'Malaysia', code: 'my' },
  { name: 'United Arab Emirates', code: 'ae' },
  { name: 'Saudi Arabia', code: 'sa' },
  { name: 'Türkiye', code: 'tr' },
  { name: 'Cyprus', code: 'cy' },
  { name: 'Malta', code: 'mt' },
  { name: 'Russia', code: 'ru' },
  { name: 'Pakistan', code: 'pk' },
  { name: 'India', code: 'in' },
  { name: 'Bangladesh', code: 'bd' },
  { name: 'Sri Lanka', code: 'lk' },
  { name: 'Thailand', code: 'th' },
  { name: 'Indonesia', code: 'id' },
  { name: 'Philippines', code: 'ph' },
  { name: 'Vietnam', code: 'vn' },
  { name: 'Taiwan', code: 'tw' },
  { name: 'Brazil', code: 'br' },
  { name: 'Mexico', code: 'mx' },
  { name: 'South Africa', code: 'za' },
  { name: 'Egypt', code: 'eg' },
  { name: 'Kenya', code: 'ke' },
  { name: 'Nigeria', code: 'ng' },
  { name: 'Ghana', code: 'gh' },
  { name: 'Mauritius', code: 'mu' },
];

interface SearchableCountrySelectProps {
  value: string;
  onChange: (countryName: string) => void;
  required?: boolean;
  className?: string;
  placeholder?: string;
}

export const SearchableCountrySelect: React.FC<SearchableCountrySelectProps> = ({
  value,
  onChange,
  required = false,
  className = '',
  placeholder = 'Select or type country...'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm('');
    }
  }, [isOpen]);

  // Selected country option
  const selectedOption = useMemo(() => {
    return COUNTRIES_50.find(
      c => c.name.toLowerCase() === (value || '').toLowerCase()
    );
  }, [value]);

  // Filtered countries (exact prefix matches ranked on top, followed by substring matches)
  const filteredCountries = useMemo(() => {
    if (!searchTerm.trim()) return COUNTRIES_50;
    const term = searchTerm.trim().toLowerCase();

    const prefixMatches: CountryOption[] = [];
    const substringMatches: CountryOption[] = [];

    COUNTRIES_50.forEach(c => {
      const lower = c.name.toLowerCase();
      if (lower.startsWith(term)) {
        prefixMatches.push(c);
      } else if (lower.includes(term)) {
        substringMatches.push(c);
      }
    });

    return [...prefixMatches, ...substringMatches];
  }, [searchTerm]);

  const handleSelect = (countryName: string) => {
    onChange(countryName);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Hidden input for HTML form validation */}
      {required && (
        <input
          type="text"
          value={value}
          onChange={() => {}}
          required
          className="sr-only"
          tabIndex={-1}
        />
      )}

      {/* Main Trigger Button / Field */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3 py-2 border rounded-lg bg-white flex items-center justify-between gap-2 cursor-pointer transition-all ${
          isOpen ? 'ring-2 ring-indigo-500 border-indigo-500' : 'hover:border-slate-400'
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          {selectedOption ? (
            <>
              <img
                src={`/top_50_country_flags_svg/${selectedOption.code}.svg`}
                alt={selectedOption.name}
                className="w-5 h-3.5 object-cover rounded-xs shadow-2xs shrink-0"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <span className="font-medium text-slate-800 text-xs truncate">
                {selectedOption.name}
              </span>
            </>
          ) : value ? (
            <>
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-medium text-slate-800 text-xs truncate">{value}</span>
            </>
          ) : (
            <>
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-400 text-xs">{placeholder}</span>
            </>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180 text-indigo-600' : ''
          }`}
        />
      </div>

      {/* Dropdown Floating Panel */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-full bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Live Search Filter Input */}
          <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search 50 countries (e.g. Ger, UK, France)..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredCountries.length > 0) {
                  e.preventDefault();
                  handleSelect(filteredCountries[0].name);
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
            />
          </div>

          {/* List of Countries */}
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((country) => {
                const isSelected = country.name.toLowerCase() === (value || '').toLowerCase();
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => handleSelect(country.name)}
                    className={`w-full px-3 py-2 flex items-center justify-between text-left transition-colors cursor-pointer text-xs ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <img
                        src={`/top_50_country_flags_svg/${country.code}.svg`}
                        alt={country.name}
                        className="w-5 h-3.5 object-cover rounded-xs shadow-2xs shrink-0"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                      <span className="truncate">{country.name}</span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-xs text-slate-400 italic">
                No matching country found.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableCountrySelect;

