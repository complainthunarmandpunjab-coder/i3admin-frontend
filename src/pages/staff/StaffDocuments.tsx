import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Upload, Download, CheckCircle, AlertTriangle, FileText } from 'lucide-react';
import type { DocumentItem, DocumentCategory, Staff } from '../../types';

export const StaffDocuments: React.FC = () => {
  const { currentUser, documents, uploadDocument, updateDocumentStatus, students, applications } = useAppStore();
  const staffUser = currentUser as Staff;
  const staffReferral = staffUser?.referralNumber || 'AICD000001';

  // Filter clients for this staff
  const myClients = students.filter(s => s.referralNumber === staffReferral);
  const myClientIds = myClients.map(c => c.id);

  // Filter documents belonging to my clients
  const myDocuments = documents.filter(d => myClientIds.includes(d.studentId));

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    studentId: myClients[0]?.id || '',
    category: 'Passport' as DocumentCategory,
    docName: ''
  });

  const categories: DocumentCategory[] = [
    'Passport',
    'CNIC',
    'Academic Certificates',
    'Transcripts',
    'English Test',
    'CV',
    'Statement of Purpose',
    'Recommendation Letter',
    'Financial Documents',
    'Offer Letter',
    'Visa Documents',
    'Other'
  ];

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = myClients.find(c => c.id === uploadForm.studentId) || myClients[0];
    const targetApp = applications.find(a => a.studentId === student?.id);

    uploadDocument({
      applicationId: targetApp?.id || 'APP-2026-0001',
      studentId: student.id,
      studentName: student.name,
      category: uploadForm.category,
      name: uploadForm.docName || `${student.name}_${uploadForm.category}.pdf`,
      size: '2.5 MB',
      status: 'Uploaded',
      fileUrl: '#'
    });

    setIsUploadOpen(false);
    setUploadForm({ studentId: myClients[0]?.id || '', category: 'Passport', docName: '' });
  };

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
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          {item.status !== 'Verified' && (
            <button
              onClick={() => updateDocumentStatus(item.id, 'Verified')}
              className="p-1 text-xs text-emerald-600 hover:bg-emerald-50 rounded font-semibold"
            >
              Verify
            </button>
          )}
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); alert(`Downloading ${item.name}`); }}
            className="p-1.5 rounded text-slate-600 hover:bg-slate-100"
            title="Download Document"
          >
            <Download className="w-4 h-4" />
          </a>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Document Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Upload, verify, and monitor client compliance documents.
          </p>
        </div>
        <Button onClick={() => setIsUploadOpen(true)} icon={<Upload className="w-4 h-4" />}>
          Upload Document
        </Button>
      </div>

      {/* Summary Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-slate-500 font-medium">Total Documents</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{myDocuments.length}</div>
          </div>
          <FileText className="w-8 h-8 text-blue-500 bg-blue-50 p-1.5 rounded-lg" />
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-slate-500 font-medium">Verified Documents</div>
            <div className="text-xl font-bold text-emerald-600 mt-1">
              {myDocuments.filter(d => d.status === 'Verified').length}
            </div>
          </div>
          <CheckCircle className="w-8 h-8 text-emerald-500 bg-emerald-50 p-1.5 rounded-lg" />
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-slate-500 font-medium">Pending / Required</div>
            <div className="text-xl font-bold text-amber-600 mt-1">
              {myDocuments.filter(d => ['Required', 'Uploaded', 'Under Review'].includes(d.status)).length}
            </div>
          </div>
          <AlertTriangle className="w-8 h-8 text-amber-500 bg-amber-50 p-1.5 rounded-lg" />
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={myDocuments}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name} ${item.studentName} ${item.category}`}
        searchPlaceholder="Search document by name, category or student..."
        filters={[
          {
            key: 'category',
            label: 'Category',
            options: categories.map(c => ({ label: c, value: c }))
          },
          {
            key: 'status',
            label: 'Status',
            options: [
              { label: 'Required', value: 'Required' },
              { label: 'Uploaded', value: 'Uploaded' },
              { label: 'Under Review', value: 'Under Review' },
              { label: 'Verified', value: 'Verified' },
              { label: 'Rejected', value: 'Rejected' }
            ]
          }
        ]}
      />

      {/* MODAL: Upload Document */}
      <Modal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload Student Document">
        <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Client *</label>
            <select
              value={uploadForm.studentId}
              onChange={e => setUploadForm({ ...uploadForm, studentId: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {myClients.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Document Category *</label>
            <select
              value={uploadForm.category}
              onChange={e => setUploadForm({ ...uploadForm, category: e.target.value as DocumentCategory })}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">File Name / Label</label>
            <input
              type="text"
              placeholder="e.g. Official_Transcripts_BS.pdf"
              value={uploadForm.docName}
              onChange={e => setUploadForm({ ...uploadForm, docName: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center bg-slate-50">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-slate-600 font-medium">Click to select PDF or image file</p>
            <p className="text-[10px] text-slate-400 mt-1">PDF, PNG, JPG up to 10MB</p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
            <Button type="submit">Upload Document</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
