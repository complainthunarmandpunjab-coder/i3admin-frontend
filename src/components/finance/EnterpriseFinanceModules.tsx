import React, { useState, useMemo } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { apiClient } from '../../services/apiClient';
import {
  Landmark,
  Wallet,
  Smartphone,
  TrendingUp,
  Download,
  Bell,
  MessageCircle,
  Mail,
  Plus,
  CheckCircle2,
  Trash2,
  RotateCcw,
  Edit3
} from 'lucide-react';
import type { Student } from '../../types';

export const exportToCsv = (filename: string, headers: string[], rows: Array<Array<string | number>>) => {
  const escape = (val: string | number) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const csvContent = [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

interface CashbookAndPnLProps {
  students: Student[];
  expenses: Array<{ amount: number; method: string }>;
  payrollSalaries: Array<{ paidAmount: number; paymentMethod: string }>;
  payrollAdvances: Array<{ amount: number; paymentMethod: string }>;
  commissions: Array<{ pkrAmount: number; status: string }>;
  refunds: Array<{ amount: number; method: string; status: string }>;
  openingBalances: Array<{ methodKey: string; openingBalance: number }>;
  onRefreshFinance: () => Promise<void>;
}

const normalizeMethodBucket = (method?: string): 'CASH' | 'BANK_TRANSFER' | 'ONLINE' => {
  const m = String(method || '').toUpperCase();
  if (m.includes('CASH')) return 'CASH';
  if (m.includes('BANK') || m.includes('CHEQUE') || m.includes('MEEZAN')) return 'BANK_TRANSFER';
  return 'ONLINE';
};

export const CashbookAndPnLPanel: React.FC<CashbookAndPnLProps> = ({
  students,
  expenses,
  payrollSalaries,
  payrollAdvances,
  commissions,
  refunds,
  openingBalances,
  onRefreshFinance
}) => {
  const [isOpeningModalOpen, setIsOpeningModalOpen] = useState(false);
  const [openingForm, setOpeningForm] = useState({ cashOpening: 0, bankOpening: 0, onlineOpening: 0 });
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);

  const openingMap = useMemo(() => {
    const map: Record<string, number> = { CASH: 0, BANK_TRANSFER: 0, ONLINE: 0 };
    for (const o of openingBalances || []) {
      map[o.methodKey] = Number(o.openingBalance || 0);
    }
    return map;
  }, [openingBalances]);

  const cashbook = useMemo(() => {
    const inflow: Record<'CASH' | 'BANK_TRANSFER' | 'ONLINE', number> = {
      CASH: 0,
      BANK_TRANSFER: 0,
      ONLINE: 0
    };
    const outflow: Record<'CASH' | 'BANK_TRANSFER' | 'ONLINE', number> = {
      CASH: 0,
      BANK_TRANSFER: 0,
      ONLINE: 0
    };

    for (const s of students) {
      const hist = Array.isArray((s as any).paymentHistory) ? (s as any).paymentHistory : [];
      if (hist.length > 0) {
        for (const h of hist) {
          inflow[normalizeMethodBucket(h.method || (s as any).paymentMethod)] += Number(h.amount || 0);
        }
      } else if (Number((s as any).paidFee || 0) > 0) {
        inflow[normalizeMethodBucket((s as any).paymentMethod)] += Number((s as any).paidFee || 0);
      }
    }

    for (const e of expenses) outflow[normalizeMethodBucket(e.method)] += Number(e.amount || 0);
    for (const sal of payrollSalaries) outflow[normalizeMethodBucket(sal.paymentMethod)] += Number(sal.paidAmount || 0);
    for (const adv of payrollAdvances) outflow[normalizeMethodBucket(adv.paymentMethod)] += Number(adv.amount || 0);
    for (const ref of refunds) {
      if (ref.status === 'REFUNDED' || ref.status === 'APPROVED') {
        outflow[normalizeMethodBucket(ref.method)] += Number(ref.amount || 0);
      }
    }

    const totalFeeCollected = inflow.CASH + inflow.BANK_TRANSFER + inflow.ONLINE;
    const totalUnivCommReceived = commissions
      .filter(c => c.status === 'RECEIVED')
      .reduce((sum, c) => sum + Number(c.pkrAmount || 0), 0);
    const totalOutflow = outflow.CASH + outflow.BANK_TRANSFER + outflow.ONLINE;
    const netProfit = totalFeeCollected + totalUnivCommReceived - totalOutflow;

    return {
      accounts: [
        {
          key: 'CASH' as const,
          label: 'Cash in Hand',
          icon: <Wallet className="w-4 h-4 text-amber-600" />,
          opening: openingMap.CASH,
          inflow: inflow.CASH,
          outflow: outflow.CASH,
          closing: openingMap.CASH + inflow.CASH - outflow.CASH
        },
        {
          key: 'BANK_TRANSFER' as const,
          label: 'Meezan Bank / Bank A/C',
          icon: <Landmark className="w-4 h-4 text-indigo-600" />,
          opening: openingMap.BANK_TRANSFER,
          inflow: inflow.BANK_TRANSFER,
          outflow: outflow.BANK_TRANSFER,
          closing: openingMap.BANK_TRANSFER + inflow.BANK_TRANSFER - outflow.BANK_TRANSFER
        },
        {
          key: 'ONLINE' as const,
          label: 'Online / JazzCash / EasyPaisa',
          icon: <Smartphone className="w-4 h-4 text-emerald-600" />,
          opening: openingMap.ONLINE,
          inflow: inflow.ONLINE,
          outflow: outflow.ONLINE,
          closing: openingMap.ONLINE + inflow.ONLINE - outflow.ONLINE
        }
      ],
      totalFeeCollected,
      totalUnivCommReceived,
      totalOutflow,
      netProfit
    };
  }, [students, expenses, payrollSalaries, payrollAdvances, commissions, refunds, openingMap]);

  const dueInstallments = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    return students
      .map(s => {
        const total = Number((s as any).totalFee || 0);
        const paid = Number((s as any).paidFee || 0);
        const remaining = Math.max(0, total - paid);
        const dueDate = (s as any).dueDate || '';
        const isOverdue = Boolean(dueDate && dueDate <= todayStr && remaining > 0);
        return { student: s, total, paid, remaining, dueDate, isOverdue };
      })
      .filter(item => item.remaining > 0)
      .sort((a, b) => {
        if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return b.remaining - a.remaining;
      })
      .slice(0, 8);
  }, [students]);

  const handleSaveOpeningBalances = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/finance/opening-balances', openingForm);
      setIsOpeningModalOpen(false);
      await onRefreshFinance();
    } catch (err: any) {
      alert(err?.message || 'Failed to update opening balances');
    }
  };

  const handleSendEmailReminder = async (item: { student: Student; remaining: number; dueDate: string }) => {
    try {
      setSendingEmailId(item.student.id);
      const res: any = await apiClient.post('/finance/fee-reminder', {
        studentId: item.student.id,
        email: item.student.email,
        studentName: item.student.name,
        remainingAmount: item.remaining,
        dueDate: item.dueDate || 'Immediate'
      });
      alert(res?.message || `Fee reminder sent to ${item.student.email}`);
    } catch (err: any) {
      alert(err?.message || 'Failed to send fee reminder email');
    } finally {
      setSendingEmailId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Net Profit & Loss + Cashbook Header */}
      <div className="bg-gradient-to-r from-[#0B142B] via-[#13244C] to-[#0F2044] text-white p-5 rounded-2xl shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-sky-300 text-[10px] font-bold uppercase tracking-wider mb-1.5">
            <TrendingUp className="w-3 h-3" /> Net P&amp;L &amp; Live Cashbook
          </span>
          <div className="flex flex-wrap items-baseline gap-4">
            <div>
              <span className="text-xs text-slate-300 block">Net Profit / Surplus (PKR)</span>
              <span className={`text-2xl font-black font-mono ${cashbook.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                PKR {cashbook.netProfit.toLocaleString()}
              </span>
            </div>
            <div className="text-xs text-slate-300 space-y-0.5 border-l border-white/15 pl-4">
              <div>Income (Fees + Univ. Comm): <strong className="text-white font-mono">PKR {(cashbook.totalFeeCollected + cashbook.totalUnivCommReceived).toLocaleString()}</strong></div>
              <div>Outflow (Expenses + Payroll + Refunds): <strong className="text-rose-300 font-mono">PKR {cashbook.totalOutflow.toLocaleString()}</strong></div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOpeningForm({
                cashOpening: openingMap.CASH,
                bankOpening: openingMap.BANK_TRANSFER,
                onlineOpening: openingMap.ONLINE
              });
              setIsOpeningModalOpen(true);
            }}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Set Opening Balances
          </button>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                `i3-student-fees-${new Date().toISOString().split('T')[0]}.csv`,
                ['Student Name', 'Email', 'Phone', 'Country', 'Referral', 'Total Fee', 'Paid Fee', 'Remaining', 'Status'],
                students.map(s => {
                  const t = Number((s as any).totalFee || 0);
                  const p = Number((s as any).paidFee || 0);
                  return [s.name, s.email, s.phone, s.country, s.referralNumber, t, p, Math.max(0, t - p), (s as any).paymentStatus || 'PENDING'];
                })
              )
            }
            className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Fees CSV
          </button>
        </div>
      </div>

      {/* 2. Bank & Cash in Hand Closing Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {cashbook.accounts.map(acc => (
          <div key={acc.key} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">{acc.label}</span>
              {acc.icon}
            </div>
            <div className="text-xl font-black font-mono text-slate-900">
              PKR {acc.closing.toLocaleString()}
            </div>
            <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100 text-[10px]">
              <div>
                <span className="text-slate-400 block">Opening</span>
                <span className="font-mono font-bold text-slate-700">{acc.opening.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Inflow (+)</span>
                <span className="font-mono font-bold text-emerald-700">+{acc.inflow.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Outflow (-)</span>
                <span className="font-mono font-bold text-rose-600">-{acc.outflow.toLocaleString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3. Due & Overdue Installments Reminder Widget */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pending &amp; Overdue Fee Installments</h3>
              <p className="text-[11px] text-slate-500">Send instant WhatsApp or Official Email reminders to students with remaining balance</p>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-bold">Student</th>
                <th className="px-4 py-2.5 font-bold">Pending Balance</th>
                <th className="px-4 py-2.5 font-bold">Due Date</th>
                <th className="px-4 py-2.5 font-bold text-right">Send Reminder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dueInstallments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                    All assigned student fee packages are cleared!
                  </td>
                </tr>
              ) : (
                dueInstallments.map(item => {
                  const cleanPhone = String(item.student.phone || '').replace(/[^\d]/g, '');
                  const waText = encodeURIComponent(
                    `Assalam-o-Alaikum ${item.student.name}, friendly reminder from i3 Global Education Accounts Desk: Your pending fee installment is PKR ${item.remaining.toLocaleString()}${item.dueDate ? ` (Due: ${item.dueDate})` : ''}. Kindly share your receipt once paid.`
                  );
                  return (
                    <tr key={item.student.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <div className="font-bold text-slate-900">{item.student.name}</div>
                        <div className="text-[10px] text-slate-400">{item.student.email} • {item.student.phone}</div>
                      </td>
                      <td className="px-4 py-2.5 font-mono font-black text-amber-600">
                        PKR {item.remaining.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 font-mono">
                        {item.dueDate ? (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.isOverdue ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-700'}`}>
                            {item.dueDate} {item.isOverdue ? '(OVERDUE)' : ''}
                          </span>
                        ) : (
                          <span className="text-slate-400">Not Set</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {cleanPhone && (
                            <a
                              href={`https://wa.me/${cleanPhone}?text=${waText}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <MessageCircle className="w-3 h-3" /> WhatsApp
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={sendingEmailId === item.student.id}
                            onClick={() => handleSendEmailReminder(item)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Mail className="w-3 h-3" />
                            <span>{sendingEmailId === item.student.id ? 'Sending...' : 'Email'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Opening Balance Modal */}
      {isOpeningModalOpen && (
        <Modal isOpen={isOpeningModalOpen} onClose={() => setIsOpeningModalOpen(false)} title="Set Cashbook Opening Balances" maxWidth="md">
          <form onSubmit={handleSaveOpeningBalances} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Cash in Hand Opening Balance (PKR)</label>
              <input
                type="number"
                value={openingForm.cashOpening}
                onChange={e => setOpeningForm({ ...openingForm, cashOpening: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Meezan Bank / Bank A/C Opening Balance (PKR)</label>
              <input
                type="number"
                value={openingForm.bankOpening}
                onChange={e => setOpeningForm({ ...openingForm, bankOpening: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Online / JazzCash / EasyPaisa Opening Balance (PKR)</label>
              <input
                type="number"
                value={openingForm.onlineOpening}
                onChange={e => setOpeningForm({ ...openingForm, onlineOpening: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-xl font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsOpeningModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-indigo-600 text-white">Save Opening Balances</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

interface UnivCommissionsAndRefundsProps {
  commissions: any[];
  refunds: any[];
  students: Student[];
  onRefreshFinance: () => Promise<void>;
}

export const UnivCommissionsAndRefundsTab: React.FC<UnivCommissionsAndRefundsProps> = ({
  commissions,
  refunds,
  students,
  onRefreshFinance
}) => {
  const [isCommModalOpen, setIsCommModalOpen] = useState(false);
  const [commForm, setCommForm] = useState({
    studentName: '',
    universityName: '',
    country: 'United Kingdom',
    intake: 'September 2026',
    currency: 'GBP',
    foreignAmount: '',
    exchangeRate: '355',
    status: 'PENDING',
    notes: ''
  });

  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundForm, setRefundForm] = useState({
    studentId: '',
    studentName: '',
    amount: '',
    method: 'BANK_TRANSFER',
    reason: '',
    status: 'PENDING'
  });

  const handleSaveCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/finance/commissions', {
        ...commForm,
        foreignAmount: Number(commForm.foreignAmount || 0),
        exchangeRate: Number(commForm.exchangeRate || 1)
      });
      setIsCommModalOpen(false);
      setCommForm({
        studentName: '',
        universityName: '',
        country: 'United Kingdom',
        intake: 'September 2026',
        currency: 'GBP',
        foreignAmount: '',
        exchangeRate: '355',
        status: 'PENDING',
        notes: ''
      });
      await onRefreshFinance();
    } catch (err: any) {
      alert(err?.message || 'Failed to save university commission');
    }
  };

  const handleSaveRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/finance/refunds', {
        ...refundForm,
        amount: Number(refundForm.amount || 0)
      });
      setIsRefundModalOpen(false);
      setRefundForm({
        studentId: '',
        studentName: '',
        amount: '',
        method: 'BANK_TRANSFER',
        reason: '',
        status: 'PENDING'
      });
      await onRefreshFinance();
    } catch (err: any) {
      alert(err?.message || 'Failed to save refund');
    }
  };

  return (
    <div className="space-y-6">
      {/* University Commissions Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">University Tuition Commissions Ledger</h3>
            <p className="text-[11px] text-slate-500">Track partner university commissions in GBP / EUR / USD &amp; PKR conversion</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                exportToCsv(
                  `i3-university-commissions-${new Date().toISOString().split('T')[0]}.csv`,
                  ['Student', 'University', 'Country', 'Currency', 'Foreign Amt', 'Rate', 'PKR Amount', 'Status'],
                  commissions.map(c => [c.studentName, c.universityName, c.country, c.currency, c.foreignAmount, c.exchangeRate, c.pkrAmount, c.status])
                )
              }
              className="text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5 mr-1" /> Export CSV
            </Button>
            <Button type="button" onClick={() => setIsCommModalOpen(true)} className="bg-indigo-600 text-white text-xs font-bold">
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Univ. Commission
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-bold">Student</th>
                <th className="px-4 py-3 font-bold">University &amp; Country</th>
                <th className="px-4 py-3 font-bold">Foreign Amount</th>
                <th className="px-4 py-3 font-bold">PKR Equivalent</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {commissions.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No university commissions logged yet.</td></tr>
              ) : (
                commissions.map(c => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">{c.studentName}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{c.universityName}</div>
                      <div className="text-[10px] text-slate-400">{c.country} • {c.intake}</div>
                    </td>
                    <td className="px-4 py-3 font-mono">{c.currency} {Number(c.foreignAmount || 0).toLocaleString()} (@{c.exchangeRate})</td>
                    <td className="px-4 py-3 font-mono font-black text-emerald-700">PKR {Number(c.pkrAmount || 0).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                        c.status === 'RECEIVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        c.status === 'INVOICED' ? 'bg-sky-50 text-sky-700 border-sky-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>{c.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {c.status !== 'RECEIVED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiClient.patch(`/finance/commissions/${c._id}`, { status: 'RECEIVED' });
                              await onRefreshFinance();
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Mark Received
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm('Delete this commission entry?')) {
                              await apiClient.delete(`/finance/commissions/${c._id}`);
                              await onRefreshFinance();
                            }
                          }}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fee Refunds Ledger Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Student Fee Refunds &amp; Deductions Ledger</h3>
            <p className="text-[11px] text-slate-500">Track approved refunds, deductions &amp; cashbook reversals</p>
          </div>
          <Button type="button" variant="outline" onClick={() => setIsRefundModalOpen(true)} className="border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 text-xs font-bold">
            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Log Fee Refund
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-bold">Student</th>
                <th className="px-4 py-3 font-bold">Refund Amount</th>
                <th className="px-4 py-3 font-bold">Method &amp; Date</th>
                <th className="px-4 py-3 font-bold">Reason</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {refunds.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No refunds recorded.</td></tr>
              ) : (
                refunds.map(r => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">{r.studentName}</td>
                    <td className="px-4 py-3 font-mono font-black text-rose-600">PKR {Number(r.amount || 0).toLocaleString()}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{r.method} • {r.refundDate}</td>
                    <td className="px-4 py-3 text-slate-700">{r.reason}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                        r.status === 'REFUNDED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {r.status !== 'REFUNDED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiClient.patch(`/finance/refunds/${r._id}`, { status: 'REFUNDED' });
                              await onRefreshFinance();
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] cursor-pointer"
                          >
                            Mark Refunded
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm('Delete refund record?')) {
                              await apiClient.delete(`/finance/refunds/${r._id}`);
                              await onRefreshFinance();
                            }
                          }}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add University Commission Modal */}
      {isCommModalOpen && (
        <Modal isOpen={isCommModalOpen} onClose={() => setIsCommModalOpen(false)} title="Add University Tuition Commission" maxWidth="md">
          <form onSubmit={handleSaveCommission} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student Name *</label>
                <input type="text" required value={commForm.studentName} onChange={e => setCommForm({ ...commForm, studentName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">University Name *</label>
                <input type="text" required value={commForm.universityName} onChange={e => setCommForm({ ...commForm, universityName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Currency</label>
                <select value={commForm.currency} onChange={e => setCommForm({ ...commForm, currency: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                  <option value="PKR">PKR</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount *</label>
                <input type="number" required value={commForm.foreignAmount} onChange={e => setCommForm({ ...commForm, foreignAmount: e.target.value })} className="w-full px-3 py-2 border rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">FX Rate to PKR</label>
                <input type="number" required value={commForm.exchangeRate} onChange={e => setCommForm({ ...commForm, exchangeRate: e.target.value })} className="w-full px-3 py-2 border rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Country</label>
                <input type="text" value={commForm.country} onChange={e => setCommForm({ ...commForm, country: e.target.value })} className="w-full px-3 py-2 border rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select value={commForm.status} onChange={e => setCommForm({ ...commForm, status: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">
                  <option value="PENDING">Pending</option>
                  <option value="INVOICED">Invoiced</option>
                  <option value="RECEIVED">Received</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsCommModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-indigo-600 text-white">Save Commission</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Log Fee Refund Modal */}
      {isRefundModalOpen && (
        <Modal isOpen={isRefundModalOpen} onClose={() => setIsRefundModalOpen(false)} title="Log Student Fee Refund" maxWidth="md">
          <form onSubmit={handleSaveRefund} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Student (or type below) *</label>
              <select
                value={refundForm.studentId}
                onChange={e => {
                  const st = students.find(s => s.id === e.target.value);
                  setRefundForm({ ...refundForm, studentId: e.target.value, studentName: st ? st.name : refundForm.studentName });
                }}
                className="w-full px-3 py-2 border rounded-xl bg-white"
              >
                <option value="">-- Custom / Manual Student --</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.email})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student Name *</label>
                <input type="text" required value={refundForm.studentName} onChange={e => setRefundForm({ ...refundForm, studentName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Refund Amount (PKR) *</label>
                <input type="number" required min={1} value={refundForm.amount} onChange={e => setRefundForm({ ...refundForm, amount: e.target.value })} className="w-full px-3 py-2 border rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Method</label>
                <select value={refundForm.method} onChange={e => setRefundForm({ ...refundForm, method: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CASH">Cash in Hand</option>
                  <option value="ONLINE">Online / JazzCash</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select value={refundForm.status} onChange={e => setRefundForm({ ...refundForm, status: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">
                  <option value="PENDING">Pending Approval</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason *</label>
              <input type="text" required value={refundForm.reason} onChange={e => setRefundForm({ ...refundForm, reason: e.target.value })} placeholder="e.g. Special case / Visa refusal refund" className="w-full px-3 py-2 border rounded-xl" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsRefundModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-rose-600 text-white">Save Refund</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
