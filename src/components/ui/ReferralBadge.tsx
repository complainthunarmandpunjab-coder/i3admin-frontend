import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface ReferralBadgeProps {
  code: string;
  showCopy?: boolean;
  className?: string;
}

export const ReferralBadge: React.FC<ReferralBadgeProps> = ({ code, showCopy = true, className = '' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-blue-400 font-mono text-xs font-semibold rounded-md border border-slate-700 ${className}`}>
      <span>REF: {code}</span>
      {showCopy && (
        <button
          onClick={handleCopy}
          type="button"
          className="text-slate-400 hover:text-white transition-colors ml-1"
          title="Copy Referral Number"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      )}
    </div>
  );
};
