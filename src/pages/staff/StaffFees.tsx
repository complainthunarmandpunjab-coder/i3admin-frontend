import React, { useState, useMemo } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import {
  CreditCard,
  Edit3,
  Download,
  History
} from 'lucide-react';
import type { Student } from '../../types';
import { generateFeeReceiptPdf } from '../../utils/feeSlipGenerator';

export const StaffFees: React.FC = () => {
  const { currentUser, role, students, staffList, updateStudent } = useAppStore();
  const isAgent =
    role === 'agent' ||
    currentUser?.role?.toLowerCase() === 'agent' ||
    (currentUser as any)?.designation?.toLowerCase().includes('agent');

  const matchedStaff = staffList.find(
    s =>
      (currentUser?.email && s.email?.toLowerCase() === currentUser.email?.toLowerCase()) ||
      (currentUser?.id && (s.id === currentUser.id || (s as any).userId === currentUser.id)) ||
      (currentUser?.name && s.name?.toLowerCase() === currentUser.name?.toLowerCase())
  );

  const staffReferral = (currentUser?.referralNumber || matchedStaff?.referralNumber || (currentUser as any)?.referralCode || '').toUpperCase();
  const staffId = matchedStaff?.id || currentUser?.id || '';

  const myClients = useMemo(() => {
    return students.filter(s => {
      const sAssignedId = (s as any).assignedStaffId?._id || s.assignedStaffId;
      return (
        (staffReferral && s.referralNumber?.toUpperCase() === staffReferral) ||
        (staffId && sAssignedId === staffId) ||
        (currentUser?.id && sAssignedId === currentUser.id) ||
        (isAgent && (s.referralNumber?.toUpperCase().startsWith('I3AGT') || !sAssignedId))
      );
    });
  }, [students, staffReferral, staffId, currentUser, isAgent]);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [feeForm, setFeeForm] = useState({
    totalFee: 0,
    alreadyPaid: 0,
    newInstallment: 0,
    paymentMethod: 'ONLINE',
    paymentStatus: 'PENDING'
  });

  const openFeeModal = (student: Student) => {
    const total = Number((student as any).totalFee || 0);
    const paid = Number((student as any).paidFee || 0);
    setSelectedStudent(student);
    setFeeForm({
      totalFee: total,
      alreadyPaid: paid,
      newInstallment: 0,
      paymentMethod: (student as any).paymentMethod || 'ONLINE',
      paymentStatus: (student as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING')
    });
    setIsFeeModalOpen(true);
  };

  const handleFeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const finalTotal = Math.max(0, Number(feeForm.totalFee || 0));
    const finalPaid = Math.max(0, Number(feeForm.alreadyPaid || 0) + Number(feeForm.newInstallment || 0));
    const autoStatus =
      finalTotal > 0 && finalPaid >= finalTotal ? 'PAID' : finalPaid > 0 ? 'PARTIAL' : 'PENDING';

    try {
      setIsSaving(true);
      await updateStudent(selectedStudent.id, {
        totalFee: finalTotal,
        paidFee: finalPaid,
        paymentStatus: autoStatus,
        paymentMethod: feeForm.paymentMethod
      } as any);
      setIsFeeModalOpen(false);
    } catch (err: any) {
      alert(err?.message || 'Failed to update student fee');
    } finally {
      setIsSaving(false);
    }
  };

  const columns: Column<Student>[] = [
    {
      header: 'Student',
      accessor: (item) => (
        <div>
          <div className="font-bold text-slate-900">{item.name}</div>
          <div className="text-[11px] text-slate-400">{item.email}</div>
        </div>
      )
    },
    {
      header: 'Country',
      accessor: (item) => <span className="font-medium text-slate-700">{item.country}</span>
    },
    {
      header: 'Total Fee (PKR)',
      accessor: (item) => (
        <span className="font-mono font-bold text-slate-900">
          PKR {Number((item as any).totalFee || 0).toLocaleString()}
        </span>
      )
    },
    {
      header: 'Paid (PKR)',
      accessor: (item) => (
        <span className="font-mono font-bold text-emerald-700">
          PKR {Number((item as any).paidFee || 0).toLocaleString()}
        </span>
      )
    },
    {
      header: 'Remaining',
      accessor: (item) => {
        const rem = Math.max(0, Number((item as any).totalFee || 0) - Number((item as any).paidFee || 0));
        return (
          <span className={`font-mono font-bold ${rem > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
            PKR {rem.toLocaleString()}
          </span>
        );
      }
    },
    {
      header: 'Status',
      accessor: (item) => {
        const total = Number((item as any).totalFee || 0);
        const paid = Number((item as any).paidFee || 0);
        const st = (item as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING');
        return (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
              st === 'PAID'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : st === 'PARTIAL'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {st}
          </span>
        );
      }
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openFeeModal(item)}
            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Add / Update Fee</span>
          </button>
          <button
            type="button"
            onClick={() => generateFeeReceiptPdf(item)}
            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
            title="Download Fee Slip PDF"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStudent(item);
              setIsHistoryOpen(true);
            }}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            title="Payment History"
          >
            <History className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-600" />
            <span>Student Fee &amp; Installment Collection</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage consultancy fee packages, record student payments, and generate fee slips for your clients
          </p>
        </div>
      </div>

      <DataTable
        data={myClients}
        columns={columns}
        keyExtractor={(item) => item.id}
        searchPlaceholder="Search student by name, email, or country..."
      />

      {/* Add / Update Fee Modal */}
      {selectedStudent && isFeeModalOpen && (
        <Modal
          isOpen={isFeeModalOpen}
          onClose={() => setIsFeeModalOpen(false)}
          title={`Manage Fee: ${selectedStudent.name}`}
          subtitle={`Country: ${selectedStudent.country} • Ref: ${selectedStudent.referralNumber || 'N/A'}`}
          maxWidth="md"
        >
          <form onSubmit={handleFeeSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Total Fee Package (PKR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={feeForm.totalFee}
                  onChange={e => setFeeForm({ ...feeForm, totalFee: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Already Paid (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={feeForm.alreadyPaid}
                  onChange={e => setFeeForm({ ...feeForm, alreadyPaid: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Add New Payment / Installment (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={feeForm.newInstallment}
                  onChange={e => setFeeForm({ ...feeForm, newInstallment: Number(e.target.value) })}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-2 border rounded-xl text-emerald-700 font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={feeForm.paymentMethod}
                  onChange={e => setFeeForm({ ...feeForm, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="ONLINE">Online Bank Transfer</option>
                  <option value="CASH">Cash in Hand</option>
                  <option value="BANK_TRANSFER">Bank Deposit</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between">
              <span className="font-bold text-indigo-900">New Total Paid:</span>
              <span className="font-mono font-black text-indigo-700 text-sm">
                PKR {(Number(feeForm.alreadyPaid || 0) + Number(feeForm.newInstallment || 0)).toLocaleString()}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsFeeModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {isSaving ? 'Saving...' : 'Save Fee Record'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Payment History Modal */}
      {selectedStudent && isHistoryOpen && (
        <Modal
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          title={`Payment History: ${selectedStudent.name}`}
          subtitle={`Total: PKR ${Number((selectedStudent as any).totalFee || 0).toLocaleString()} • Paid: PKR ${Number((selectedStudent as any).paidFee || 0).toLocaleString()}`}
          maxWidth="lg"
        >
          <div className="space-y-2 text-xs">
            {Array.isArray((selectedStudent as any).paymentHistory) && (selectedStudent as any).paymentHistory.length > 0 ? (
              (selectedStudent as any).paymentHistory.map((h: any, idx: number) => (
                <div key={h.id || idx} className="p-3 border rounded-xl flex items-center justify-between bg-slate-50">
                  <div>
                    <div className="font-bold text-slate-900">PKR {Number(h.amount || 0).toLocaleString()} ({h.method || 'ONLINE'})</div>
                    <div className="text-[11px] text-slate-500">
                      {h.date ? new Date(h.date).toLocaleDateString('en-GB') : ''} • Recorded by {h.recordedBy || 'Staff'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => generateFeeReceiptPdf(selectedStudent, h)}
                    className="px-2.5 py-1 bg-white border rounded-lg text-indigo-700 font-bold hover:bg-indigo-50 cursor-pointer"
                  >
                    Slip PDF
                  </button>
                </div>
              ))
            ) : (
              <p className="text-center py-6 text-slate-400">No fee installments recorded yet.</p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
