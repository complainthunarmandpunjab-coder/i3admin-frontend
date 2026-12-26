import React, { useEffect, useState } from 'react';
import { apiClient } from '../../services/apiClient';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import {
  FileCheck2,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Eye,
  RefreshCw,
  FileText,
  Lock
} from 'lucide-react';

interface ConsentRecord {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  cnic?: string;
  passportNumber?: string;
  country: string;
  referralNumber: string;
  approvalStatus?: string;
  consentStatus?: string;
  consentAgreement?: {
    agreementDate: string;
    referenceNumber: string;
    country: string;
    totalFee: number;
    initialPayment: number;
    secondPayment: number;
    thirdPayment: number;
    preparedByName?: string;
    preparedAt?: string;
  };
  consentProof?: {
    readCarefully: boolean;
    agreedToFeesAndTerms: boolean;
    confirmedAccuracyAndSigned: boolean;
    agreedAt?: string;
    ipAddress?: string;
    userAgent?: string;
  };
}

export const AdminConsents: React.FC = () => {
  const [records, setRecords] = useState<ConsentRecord[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<ConsentRecord | null>(null);

  const fetchConsents = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<any>('/students/consents/list');
      if (res) {
        setRecords(Array.isArray(res.students) ? res.students : []);
        setLogs(Array.isArray(res.logs) ? res.logs : []);
      }
    } catch (err) {
      console.error('Failed to load consent agreements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConsents();
  }, []);

  const agreedCount = records.filter((r) => r.consentStatus === 'AGREED').length;
  const pendingStudentCount = records.filter((r) => r.consentStatus === 'PENDING_STUDENT').length;
  const pendingApprovalCount = records.filter((r) => r.approvalStatus === 'PENDING_APPROVAL').length;

  const columns: Column<ConsentRecord>[] = [
    {
      header: 'Student / Client',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900">{item.fullName}</div>
          <div className="text-[11px] text-slate-500">{item.email} • {item.phone}</div>
          <div className="text-[11px] font-mono text-slate-600">CNIC: {item.cnic || 'N/A'}</div>
        </div>
      )
    },
    {
      header: 'Reference & Country',
      accessor: (item) => (
        <div>
          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[11px] font-bold">
            {item.consentAgreement?.referenceNumber || item.referralNumber || 'UNASSIGNED'}
          </span>
          <div className="text-xs text-slate-700 mt-1 font-medium">
            {item.consentAgreement?.country || item.country}
          </div>
        </div>
      )
    },
    {
      header: 'Clause 6 Fee (PKR)',
      accessor: (item) => (
        <div className="text-xs">
          <div className="font-bold text-slate-900">
            PKR {Number(item.consentAgreement?.totalFee || 0).toLocaleString()}
          </div>
          {item.consentAgreement && (
            <div className="text-[10px] text-slate-500">
              1st: {Number(item.consentAgreement.initialPayment || 0).toLocaleString()} | 2nd: {Number(item.consentAgreement.secondPayment || 0).toLocaleString()} | 3rd: {Number(item.consentAgreement.thirdPayment || 0).toLocaleString()}
            </div>
          )}
        </div>
      )
    },
    {
      header: 'Consent Status',
      accessor: (item) => {
        if (item.consentStatus === 'AGREED') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> Agreed &amp; Signed
            </span>
          );
        }
        if (item.consentStatus === 'PENDING_STUDENT') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
              <Clock className="w-3.5 h-3.5" /> Awaiting Student Consent
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <Lock className="w-3.5 h-3.5" /> Pending Approval
          </span>
        );
      }
    },
    {
      header: 'Digital Proof (Timestamp & IP)',
      accessor: (item) =>
        item.consentStatus === 'AGREED' && item.consentProof?.agreedAt ? (
          <div className="text-[11px]">
            <div className="font-semibold text-emerald-800">
              {new Date(item.consentProof.agreedAt).toLocaleString('en-GB')}
            </div>
            <div className="font-mono text-slate-500">IP: {item.consentProof.ipAddress || 'Verified'}</div>
          </div>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setSelectedRecord(item)}
          className="text-xs flex items-center gap-1"
        >
          <Eye className="w-3.5 h-3.5" /> View Form &amp; Proof
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-6 h-6 text-indigo-600" />
            Consultancy Consent Agreements &amp; Legal Proof Logs
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track digitally signed Consultancy Services Agreements, timestamps, IP proofs, and audit history.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={fetchConsents} isLoading={loading} className="flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Records
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Agreed &amp; Digitally Signed</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{agreedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Awaiting Student Acceptance</p>
            <p className="text-2xl font-extrabold text-amber-700 mt-1">{pendingStudentCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Pending Consultant Approval</p>
            <p className="text-2xl font-extrabold text-rose-700 mt-1">{pendingApprovalCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Agreements Table */}
      <DataTable
        columns={columns}
        data={records}
        keyExtractor={(item) => item._id}
        searchField={(item) => `${item.fullName} ${item.email} ${item.cnic || ''} ${item.referralNumber}`}
        searchPlaceholder="Search by student name, email, CNIC, or referral code..."
      />

      {/* Immutable Proof / Audit Logs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600" /> Consent &amp; Approval Audit Proof Logs
        </h2>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">No consent audit logs recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {logs.map((log, idx) => (
              <div key={log._id || idx} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold mr-2 ${
                    log.action === 'CONSENT_AGREEMENT_ACCEPTED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-indigo-100 text-indigo-800'
                  }`}>
                    {log.action}
                  </span>
                  <span className="font-semibold text-slate-800">{log.actorName}</span>
                  <p className="text-slate-600 mt-0.5">{log.description}</p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {log.createdAt ? new Date(log.createdAt).toLocaleString('en-GB') : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* View Signed Agreement Modal */}
      {selectedRecord && (
        <Modal
          isOpen={!!selectedRecord}
          onClose={() => setSelectedRecord(null)}
          title={`Consultancy Services Agreement — ${selectedRecord.fullName}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="space-y-1">
                <p className="font-bold text-indigo-800 uppercase text-[10px]">Agreement &amp; Consultant</p>
                <p><strong>Agreement Date:</strong> {selectedRecord.consentAgreement?.agreementDate || 'N/A'}</p>
                <p><strong>Reference:</strong> {selectedRecord.consentAgreement?.referenceNumber || selectedRecord.referralNumber}</p>
                <p><strong>Prepared By:</strong> {selectedRecord.consentAgreement?.preparedByName || 'Consultant'}</p>
                <p><strong>Country:</strong> {selectedRecord.consentAgreement?.country || selectedRecord.country}</p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-indigo-800 uppercase text-[10px]">Client / Applicant</p>
                <p><strong>Name:</strong> {selectedRecord.fullName}</p>
                <p><strong>CNIC:</strong> {selectedRecord.cnic || 'N/A'}</p>
                <p><strong>Phone:</strong> {selectedRecord.phone}</p>
                <p><strong>Email:</strong> {selectedRecord.email}</p>
              </div>
            </div>

            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
              <p className="font-bold text-blue-900">Clause 6 — Agreed Consultancy Fees (PKR)</p>
              <p><strong>Total Fee:</strong> PKR {Number(selectedRecord.consentAgreement?.totalFee || 0).toLocaleString()}</p>
              <p><strong>1st (Initial Registration):</strong> PKR {Number(selectedRecord.consentAgreement?.initialPayment || 0).toLocaleString()}</p>
              <p><strong>2nd (Upon Admission Approval):</strong> PKR {Number(selectedRecord.consentAgreement?.secondPayment || 0).toLocaleString()}</p>
              <p><strong>3rd (Upon Visa Filing):</strong> PKR {Number(selectedRecord.consentAgreement?.thirdPayment || 0).toLocaleString()}</p>
            </div>

            {selectedRecord.consentStatus === 'AGREED' && selectedRecord.consentProof ? (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl space-y-1.5 text-emerald-900">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Verified Digital Consent &amp; Proof
                </p>
                <p>&#10003; Carefully read &amp; understood all 12 clauses: <strong>{selectedRecord.consentProof.readCarefully ? 'CONFIRMED' : 'NO'}</strong></p>
                <p>&#10003; Agreed to Clause 6 Fees &amp; Clause 7 Non-Refundable Policy: <strong>{selectedRecord.consentProof.agreedToFeesAndTerms ? 'CONFIRMED' : 'NO'}</strong></p>
                <p>&#10003; Confirmed accuracy &amp; digitally signed: <strong>{selectedRecord.consentProof.confirmedAccuracyAndSigned ? 'CONFIRMED' : 'NO'}</strong></p>
                <p className="pt-1 border-t border-emerald-200 font-mono text-[11px]">
                  Agreed At: {selectedRecord.consentProof.agreedAt ? new Date(selectedRecord.consentProof.agreedAt).toLocaleString('en-GB') : 'N/A'} | IP: {selectedRecord.consentProof.ipAddress || 'Verified'}
                </p>
              </div>
            ) : (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
                Student has not digitally signed this agreement yet.
              </div>
            )}

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelectedRecord(null)}>Close</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
