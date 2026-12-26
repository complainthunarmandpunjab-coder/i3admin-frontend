import React from 'react';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const getBadgeStyle = (val: string) => {
    switch (val) {
      // Success / Approved
      case 'Approved':
      case 'Visa Approved':
      case 'Completed':
      case 'Unconditional Offer':
      case 'Converted':
      case 'Verified':
      case 'active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';

      // Pending / Amber / Under Review
      case 'Under Review':
      case 'Submitted':
      case 'Visa Processing':
      case 'Conditional Offer':
      case 'In Progress':
      case 'Ready for Submission':
      case 'Interested':
      case 'Qualified':
      case 'Follow-up':
      case 'Contacted':
        return 'bg-amber-50 text-amber-700 border-amber-200';

      // Draft / Neutral / Initial
      case 'Draft':
      case 'Documents Pending':
      case 'Required':
      case 'New':
      case 'Application Started':
      case 'Uploaded':
        return 'bg-blue-50 text-blue-700 border-blue-200';

      // Rejected / Error / Inactive
      case 'Rejected':
      case 'Visa Rejected':
      case 'Withdrawn':
      case 'Lost':
      case 'inactive':
        return 'bg-rose-50 text-rose-700 border-rose-200';

      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getBadgeStyle(
        status
      )} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 fill-current bg-current opacity-75"></span>
      {status}
    </span>
  );
};
