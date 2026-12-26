import React from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Download, FileText } from 'lucide-react';
import type { DocumentItem } from '../../types';

export const AdminDocuments: React.FC = () => {
  const { documents, updateDocumentStatus } = useAppStore();

  const columns: Column<DocumentItem>[] = [
    {
      header: 'Category',
      accessor: (item) => (
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-900">{item.category}</span>
        </div>
      )
    },
    {
      header: 'Document Name',
      accessor: (item) => (
        <div>
          <div className="font-mono text-xs text-slate-800">{item.name}</div>
          <div className="text-[10px] text-slate-400">{item.size}</div>
        </div>
      )
    },
    {
      header: 'Student Name',
      accessor: 'studentName'
    },
    {
      header: 'Uploaded Date',
      accessor: (item) => <span className="text-xs text-slate-600">{item.uploadedAt || 'Pending Upload'}</span>
    },
    {
      header: 'Status',
      accessor: (item) => <StatusBadge status={item.status} />
    },
    {
      header: 'Admin Actions',
      accessor: (item) => (
        <div className="flex items-center gap-2 text-xs font-semibold">
          {item.status !== 'Verified' && (
            <button onClick={() => updateDocumentStatus(item.id, 'Verified')} className="text-emerald-600 hover:underline">
              Verify
            </button>
          )}
          {item.status !== 'Rejected' && (
            <button onClick={() => updateDocumentStatus(item.id, 'Rejected')} className="text-rose-600 hover:underline">
              Reject
            </button>
          )}
          <a href="#" onClick={(e) => { e.preventDefault(); alert(`Downloading ${item.name}`); }} className="p-1 hover:text-blue-600">
            <Download className="w-4 h-4" />
          </a>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Organization Document Repository</h1>
        <p className="text-xs text-slate-500 mt-1">Master list of all verification and compliance documents across all students.</p>
      </div>

      <DataTable
        columns={columns}
        data={documents}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name} ${item.studentName} ${item.category}`}
        searchPlaceholder="Search document by name, category or student..."
      />
    </div>
  );
};
