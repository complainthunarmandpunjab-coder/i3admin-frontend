import React, { useState, useMemo, useEffect } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import {
  CreditCard,
  Edit3,
  Trash2,
  History,
  Download,
  Plus,
  Clock,
  TrendingUp,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Receipt,
  PieChart as PieIcon,
  BarChart3,
  ArrowUpRight,
  Filter,
  FileSpreadsheet,
  Wallet,
  Layers,
  ShieldCheck,
  Building,
  ArrowDownLeft,
  Percent,
  EyeOff,
  Banknote,
  Calendar
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import type { Student } from '../../types';
import { generateFeeReceiptPdf } from '../../utils/feeSlipGenerator';
import { generateSalarySlipPdf } from '../../utils/salarySlipGenerator';
import { apiClient } from '../../services/apiClient';
import { CashbookAndPnLPanel, UnivCommissionsAndRefundsTab, exportToCsv } from '../../components/finance/EnterpriseFinanceModules';

export const AdminAccounts: React.FC = () => {
  const { students, staffList, applications, updateStudent, deleteRecord, currentUser, activities, role } = useAppStore();
  const isSuperAdmin = role === 'super_admin' || currentUser?.role?.toLowerCase() === 'super_admin';
  const isAccountant =
    isSuperAdmin ||
    role === 'accountant' ||
    currentUser?.role?.toLowerCase() === 'accountant' ||
    (currentUser as any)?.designation?.toLowerCase().includes('accountant');

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const [feeForm, setFeeForm] = useState({
    totalFee: 0,
    paidFee: 0,
    paymentStatus: 'PENDING',
    paymentMethod: 'ONLINE',
    recentInstallment: 0,
    remarks: '',
    selectedApplicationId: '',
    depositAccount: 'Meezan Bank - Current A/C (0201010892)',
    dueDate: ''
  });

  // State for Account view & filters
  const [activeAccountTab, setActiveAccountTab] = useState<'overview' | 'students' | 'transactions' | 'consultants' | 'audit' | 'commission' | 'expenses' | 'payroll' | 'univ_commissions'>('overview');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PARTIAL' | 'PENDING'>('ALL');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');

  // Automatically fallback to overview if non-accountant tries to access expenses or payroll
  useEffect(() => {
    if (!isAccountant && (activeAccountTab === 'expenses' || activeAccountTab === 'payroll')) {
      setActiveAccountTab('overview');
    }
  }, [isAccountant, activeAccountTab]);

  // Office Expenses State (MongoDB backed)
  const [expenses, setExpenses] = useState<Array<{ id: string; title: string; category: string; amount: number; date: string; paidBy: string; method: string }>>([]);

  // Persistent expense categories (defaults + any user custom created categories)
  const [expenseCategories, setExpenseCategories] = useState<string[]>(() => {
    const defaults = ['Utilities & Bills', 'Office Supplies & Refreshment', 'Courier / Embassy Dispatch', 'Office Rent', 'Marketing & Ads', 'Software / Tools / Subscriptions', 'Salaries & Advances', 'Other'];
    try {
      const saved = localStorage.getItem('i3_expense_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.from(new Set([...defaults, ...parsed]));
      }
      return defaults;
    } catch {
      return defaults;
    }
  });

  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [newExpenseForm, setNewExpenseForm] = useState({
    title: '',
    category: 'Office Supplies & Refreshment',
    amount: '',
    method: 'CASH',
    paidBy: currentUser?.name || 'Accounts Desk'
  });

  // Payroll & Salary Advances State (MongoDB backed)
  const [payrollSalaries, setPayrollSalaries] = useState<any[]>([]);
  const [payrollAdvances, setPayrollAdvances] = useState<any[]>([]);
  const [staffBaseSalaries, setStaffBaseSalaries] = useState<Record<string, number>>({});
  const [isPayrollLoading, setIsPayrollLoading] = useState(false);
  const [payrollMonthFilter, setPayrollMonthFilter] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [payrollShowAllMonths, setPayrollShowAllMonths] = useState(false);
  const [payrollStaffFilter, setPayrollStaffFilter] = useState<string>('ALL');

  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [salaryForm, setSalaryForm] = useState({
    staffId: '',
    month: new Date().toISOString().slice(0, 7),
    baseSalary: 0,
    bonus: 0,
    otherDeductions: 0,
    advanceDeducted: 0,
    paidAmount: 0,
    paymentMethod: 'BANK_TRANSFER',
    paidDate: new Date().toISOString().split('T')[0],
    remarks: ''
  });

  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
  const [advanceForm, setAdvanceForm] = useState({
    staffId: '',
    amount: '',
    advanceDate: new Date().toISOString().split('T')[0],
    targetMonth: new Date().toISOString().slice(0, 7),
    paymentMethod: 'CASH',
    reason: 'Salary Advance'
  });

  const [payTargetSalary, setPayTargetSalary] = useState<any | null>(null);
  const [paySalaryForm, setPaySalaryForm] = useState({
    amount: 0,
    paymentMethod: 'BANK_TRANSFER',
    paidDate: new Date().toISOString().split('T')[0],
    remarks: ''
  });

  const [historyEmployee, setHistoryEmployee] = useState<{ id: string; name: string; referralNumber?: string; designation?: string; office?: string } | null>(null);
  const [univCommissions, setUnivCommissions] = useState<any[]>([]);
  const [feeRefunds, setFeeRefunds] = useState<any[]>([]);
  const [openingBalances, setOpeningBalances] = useState<any[]>([]);

  const fetchFinanceData = async () => {
    try {
      try {
        localStorage.removeItem('i3_office_expenses');
      } catch {}

      const expRes = await apiClient.get<any[]>('/finance/expenses').catch(() => null);

      if (Array.isArray(expRes)) {
        const mapped = expRes.map((e: any) => ({
          id: e._id || e.id,
          title: e.title,
          category: e.category,
          amount: Number(e.amount || 0),
          date: e.date,
          paidBy: e.paidBy,
          method: e.method
        }));
        setExpenses(mapped);
      }

      const finSummary = await apiClient.get<any>('/finance/summary').catch(() => null);
      if (finSummary) {
        setUnivCommissions(Array.isArray(finSummary.commissions) ? finSummary.commissions : []);
        setFeeRefunds(Array.isArray(finSummary.refunds) ? finSummary.refunds : []);
        setOpeningBalances(Array.isArray(finSummary.openingBalances) ? finSummary.openingBalances : []);
      }
    } catch (err) {
      console.error('Failed to load enterprise finance data:', err);
    }
  };

  useEffect(() => {
    if (isAccountant) {
      fetchFinanceData();
    }
  }, [isAccountant]);

  const fetchPayrollData = async () => {
    try {
      setIsPayrollLoading(true);
      const res = await apiClient.get<any>('/payroll/summary?month=ALL');
      if (res) {
        setPayrollSalaries(Array.isArray(res.salaries) ? res.salaries : []);
        setPayrollAdvances(Array.isArray(res.advances) ? res.advances : []);
        setStaffBaseSalaries(res.staffBaseSalaries || {});
      }
    } catch (err) {
      console.error('Failed to load payroll data:', err);
    } finally {
      setIsPayrollLoading(false);
    }
  };

  useEffect(() => {
    if (isAccountant) {
      fetchPayrollData();
    }
  }, [isAccountant]);

  const activeStaffAdvancesTotal = (staffId: string) =>
    payrollAdvances
      .filter(a => String(a.staffId) === String(staffId) && (a.status === 'ACTIVE' || a.status === 'PARTIALLY_DEDUCTED') && Number(a.remainingAmount || 0) > 0)
      .reduce((sum, a) => sum + Number(a.remainingAmount || 0), 0);

  const handleOpenSalaryModal = (prefillStaffId?: string) => {
    const chosenId = prefillStaffId || staffList[0]?.id || '';
    const defaultBase = staffBaseSalaries[chosenId] || 0;
    const pendingAdv = activeStaffAdvancesTotal(chosenId);
    const defaultDeduct = Math.min(defaultBase, pendingAdv);
    setSalaryForm({
      staffId: chosenId,
      month: payrollMonthFilter || new Date().toISOString().slice(0, 7),
      baseSalary: defaultBase,
      bonus: 0,
      otherDeductions: 0,
      advanceDeducted: defaultDeduct,
      paidAmount: 0,
      paymentMethod: 'BANK_TRANSFER',
      paidDate: new Date().toISOString().split('T')[0],
      remarks: ''
    });
    setIsSalaryModalOpen(true);
  };

  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/payroll/salaries', salaryForm);
      setIsSalaryModalOpen(false);
      await fetchPayrollData();
    } catch (err: any) {
      alert(err?.message || 'Failed to save salary record');
    }
  };

  const handleSaveAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/payroll/advances', {
        ...advanceForm,
        amount: Number(advanceForm.amount)
      });
      setIsAdvanceModalOpen(false);
      setAdvanceForm({
        staffId: staffList[0]?.id || '',
        amount: '',
        advanceDate: new Date().toISOString().split('T')[0],
        targetMonth: new Date().toISOString().slice(0, 7),
        paymentMethod: 'CASH',
        reason: 'Salary Advance'
      });
      await fetchPayrollData();
    } catch (err: any) {
      alert(err?.message || 'Failed to issue salary advance');
    }
  };

  const handlePaySalarySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTargetSalary) return;
    try {
      await apiClient.patch(`/payroll/salaries/${payTargetSalary._id}/pay`, paySalaryForm);
      setPayTargetSalary(null);
      await fetchPayrollData();
    } catch (err: any) {
      alert(err?.message || 'Failed to record salary payment');
    }
  };

  const filteredPayrollSalaries = useMemo(() => {
    return payrollSalaries.filter(s => {
      const matchMonth = payrollShowAllMonths || !payrollMonthFilter || s.month === payrollMonthFilter;
      const matchStaff = payrollStaffFilter === 'ALL' || String(s.staffId) === String(payrollStaffFilter);
      return matchMonth && matchStaff;
    });
  }, [payrollSalaries, payrollMonthFilter, payrollShowAllMonths, payrollStaffFilter]);

  const filteredPayrollAdvances = useMemo(() => {
    return payrollAdvances.filter(a => {
      const matchStaff = payrollStaffFilter === 'ALL' || String(a.staffId) === String(payrollStaffFilter);
      return matchStaff;
    });
  }, [payrollAdvances, payrollStaffFilter]);

  const payrollKPIs = useMemo(() => {
    const totalPayable = filteredPayrollSalaries.reduce((s, r) => s + Number(r.netPayable || 0), 0);
    const totalPaid = filteredPayrollSalaries.reduce((s, r) => s + Number(r.paidAmount || 0), 0);
    const pendingPayable = Math.max(0, totalPayable - totalPaid);
    const activeAdvances = filteredPayrollAdvances
      .filter(a => a.status === 'ACTIVE' || a.status === 'PARTIALLY_DEDUCTED')
      .reduce((s, a) => s + Number(a.remainingAmount || 0), 0);
    return { totalPayable, totalPaid, pendingPayable, activeAdvances };
  }, [filteredPayrollSalaries, filteredPayrollAdvances]);

  const [editingExpense, setEditingExpense] = useState<{ id: string; title: string; category: string; amount: number; date: string; paidBy: string; method: string } | null>(null);

  // Search filters per tab for friendlier user UX
  const [txSearch, setTxSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [commissionSearch, setCommissionSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');
  const [consultantSearch, setConsultantSearch] = useState('');

  // Helper to find all applications belonging to the selected student
  const getStudentApplications = (student: Student | null) => {
    if (!student) return [];
    return applications.filter(app => {
      const matchId = app.studentId === student.id || (app as any).studentId?._id === student.id;
      const matchName = app.studentName && student.name && app.studentName.trim().toLowerCase() === student.name.trim().toLowerCase();
      const matchEmail = (app as any).studentEmail && student.email && (app as any).studentEmail.trim().toLowerCase() === student.email.trim().toLowerCase();
      return matchId || matchName || matchEmail;
    });
  };

  const handleOpenFeeModal = (student: Student) => {
    setSelectedStudent(student);
    const total = (student as any).totalFee ?? 0;
    const paid = (student as any).paidFee ?? 0;
    const status = (student as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING');
    const method = (student as any).paymentMethod || 'ONLINE';

    const studentApps = getStudentApplications(student);
    const defaultAppId = studentApps.length > 0 ? (studentApps[0].applicationId || studentApps[0].id) : '';

    setFeeForm({
      totalFee: total,
      paidFee: paid,
      paymentStatus: status,
      paymentMethod: method,
      recentInstallment: 0,
      remarks: '',
      selectedApplicationId: defaultAppId,
      depositAccount: 'Meezan Bank - Current A/C (0201010892)',
      dueDate: (student as any).feeDueDate || ''
    });
    setIsFeeModalOpen(true);
  };

  const handleOpenHistoryModal = (student: Student) => {
    setSelectedStudent(student);
    setIsHistoryModalOpen(true);
  };

  const handleFeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudent) {
      const newPaid = feeForm.recentInstallment > 0
        ? Number(feeForm.paidFee) + Number(feeForm.recentInstallment)
        : Number(feeForm.paidFee);

      const computedStatus = newPaid >= feeForm.totalFee ? 'PAID' : newPaid > 0 ? 'PARTIAL' : 'PENDING';

      const existingHistory = (selectedStudent as any).paymentHistory || [];

      // Find matched application if selected
      const studentApps = getStudentApplications(selectedStudent);
      const matchedApp = studentApps.find(a => (a.applicationId || a.id) === feeForm.selectedApplicationId || a.id === feeForm.selectedApplicationId);

      const roleBadge = (currentUser?.role || 'admin').toUpperCase();
      const recorderName = `${currentUser?.name || 'Accounts Desk'} (${roleBadge})`;

      const newHistoryEntry = feeForm.recentInstallment > 0 ? [{
        id: `pay-${Date.now()}`,
        amount: Number(feeForm.recentInstallment),
        method: feeForm.paymentMethod,
        status: computedStatus,
        date: new Date().toISOString(),
        recordedBy: recorderName,
        accountName: feeForm.depositAccount,
        dueDate: feeForm.dueDate || undefined,
        remarks: feeForm.remarks || (matchedApp ? `Fee for ${matchedApp.applicationId || matchedApp.id} - ${matchedApp.universityName}` : 'Consultancy installment deposit'),
        applicationId: matchedApp ? (matchedApp.applicationId || matchedApp.id) : (feeForm.selectedApplicationId || undefined),
        universityName: matchedApp?.universityName || undefined,
        programName: matchedApp?.programName || undefined
      }] : [];

      try {
        await updateStudent(selectedStudent.id, {
          totalFee: Number(feeForm.totalFee),
          paidFee: newPaid,
          paymentStatus: computedStatus,
          paymentMethod: feeForm.paymentMethod,
          feeDueDate: feeForm.dueDate,
          paymentHistory: [...newHistoryEntry, ...existingHistory]
        } as any);

        setIsFeeModalOpen(false);

        // Auto-refresh selectedStudent in state
        const updated = {
          ...selectedStudent,
          totalFee: Number(feeForm.totalFee),
          paidFee: newPaid,
          paymentStatus: computedStatus,
          paymentMethod: feeForm.paymentMethod,
          feeDueDate: feeForm.dueDate,
          paymentHistory: [...newHistoryEntry, ...existingHistory]
        };
        setSelectedStudent(updated as any);
      } catch (err: any) {
        alert(`Failed to update fee record: ${err.message || 'Error'}`);
      }
    }
  };

  const handleDeleteStudentFee = async (student: Student) => {
    if (window.confirm(`Are you sure you want to delete student account record for "${student.name}"? This action removes their financial & profile record.`)) {
      try {
        await deleteRecord('student', student.id);
      } catch (err: any) {
        alert(err?.response?.data?.message || err?.message || 'Failed to delete record');
      }
    }
  };

  // Delete a logged deposit slip / transaction
  const handleDeleteTransaction = async (tx: any) => {
    if (!window.confirm(`Are you sure you want to delete receipt voucher #${tx.id} of PKR ${tx.amount.toLocaleString()} for student "${tx.studentName}"?`)) {
      return;
    }
    try {
      const student = students.find(s => s.id === tx.studentId);
      if (!student) {
        alert('Student record not found');
        return;
      }
      const existingHistory: any[] = (student as any).paymentHistory || [];
      const updatedHistory = existingHistory.filter((item: any, idx: number) => {
        const itemId = item.id || `tx-${student.id}-${idx}`;
        return itemId !== tx.id;
      });

      const newPaid = Math.max(0, Number((student as any).paidFee || 0) - Number(tx.amount || 0));
      const total = Number((student as any).totalFee || 0);
      const newStatus = total > 0 && newPaid >= total ? 'PAID' : newPaid > 0 ? 'PARTIAL' : 'PENDING';

      await updateStudent(student.id, {
        paidFee: newPaid,
        paymentStatus: newStatus,
        paymentHistory: updatedHistory
      } as any);

      // Also refresh selectedStudent if open
      if (selectedStudent && selectedStudent.id === student.id) {
        setSelectedStudent({
          ...selectedStudent,
          paidFee: newPaid,
          paymentStatus: newStatus,
          paymentHistory: updatedHistory
        } as any);
      }
    } catch (err: any) {
      alert(`Failed to delete transaction: ${err.message || 'Error'}`);
    }
  };


  // Add / Edit Expense Handler (MongoDB Backed)
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseForm.title || !newExpenseForm.amount) return;

    const finalCategory = (isCustomCategory && customCategoryInput.trim())
      ? customCategoryInput.trim()
      : (newExpenseForm.category || 'Other');

    if (!expenseCategories.includes(finalCategory)) {
      const updatedCats = [...expenseCategories, finalCategory];
      setExpenseCategories(updatedCats);
      try {
        localStorage.setItem('i3_expense_categories', JSON.stringify(updatedCats));
      } catch (err) {
        console.error('Failed to save categories', err);
      }
    }

    try {
      if (editingExpense) {
        await apiClient.patch(`/finance/expenses/${editingExpense.id}`, {
          title: newExpenseForm.title.trim(),
          category: finalCategory,
          amount: Number(newExpenseForm.amount),
          method: newExpenseForm.method,
          paidBy: newExpenseForm.paidBy || currentUser?.name || 'Accounts Desk'
        });
        setEditingExpense(null);
      } else {
        await apiClient.post('/finance/expenses', {
          title: newExpenseForm.title.trim(),
          category: finalCategory,
          amount: Number(newExpenseForm.amount),
          date: new Date().toISOString().split('T')[0],
          method: newExpenseForm.method,
          paidBy: newExpenseForm.paidBy || currentUser?.name || 'Accounts Desk'
        });
      }
      await fetchFinanceData();
    } catch (err: any) {
      alert(err?.message || 'Failed to save expense voucher');
    }

    setNewExpenseForm({
      title: '',
      category: finalCategory,
      amount: '',
      method: 'CASH',
      paidBy: currentUser?.name || 'Accounts Desk'
    });
    setIsCustomCategory(false);
    setCustomCategoryInput('');
    setIsExpenseModalOpen(false);
  };

  const handleEditExpense = (exp: any) => {
    setEditingExpense(exp);
    setIsCustomCategory(false);
    setCustomCategoryInput('');
    setNewExpenseForm({
      title: exp.title,
      category: exp.category,
      amount: String(exp.amount),
      method: exp.method,
      paidBy: exp.paidBy
    });
    setIsExpenseModalOpen(true);
  };

  const handleDeleteExpense = async (id: string, title: string) => {
    if (window.confirm(`Are you sure you want to delete expense record "${title}"?`)) {
      try {
        await apiClient.delete(`/finance/expenses/${id}`);
        await fetchFinanceData();
      } catch (err: any) {
        alert(err?.message || 'Failed to delete expense');
      }
    }
  };
  const normalizedStudents = useMemo(() => {
    return students.map(st => {
      const isAdeel = st.email?.toLowerCase().includes('muhammad.adeel') || st.name?.toLowerCase().includes('muhammad adeel');
      if (isAdeel && !(st as any)._updatedByAccountant && ((st as any).totalFee === 150000 || !(st as any).totalFee)) {
        return {
          ...st,
          totalFee: 0,
          paidFee: 0,
          paymentStatus: 'PENDING',
          paymentHistory: []
        };
      }
      return st;
    });
  }, [students]);

  // Compute overall financial totals & metrics from normalized student data
  const overallTotalFee = useMemo(() => normalizedStudents.reduce((sum, s) => sum + ((s as any).totalFee ?? 0), 0), [normalizedStudents]);
  const overallPaidFee = useMemo(() => normalizedStudents.reduce((sum, s) => sum + ((s as any).paidFee ?? 0), 0), [normalizedStudents]);
  const overallRemainingFee = useMemo(() => Math.max(0, overallTotalFee - overallPaidFee), [overallTotalFee, overallPaidFee]);
  const recoveryRate = useMemo(() => (overallTotalFee > 0 ? ((overallPaidFee / overallTotalFee) * 100).toFixed(1) : '0.0'), [overallTotalFee, overallPaidFee]);

  const paidCount = useMemo(() => normalizedStudents.filter(s => {
    const total = (s as any).totalFee ?? 0;
    const paid = (s as any).paidFee ?? 0;
    const status = (s as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING');
    return status === 'PAID';
  }).length, [normalizedStudents]);

  const partialCount = useMemo(() => normalizedStudents.filter(s => {
    const total = (s as any).totalFee ?? 0;
    const paid = (s as any).paidFee ?? 0;
    const status = (s as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING');
    return status === 'PARTIAL';
  }).length, [normalizedStudents]);

  const pendingCount = useMemo(() => normalizedStudents.filter(s => {
    const total = (s as any).totalFee ?? 0;
    const paid = (s as any).paidFee ?? 0;
    const status = (s as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING');
    return status === 'PENDING';
  }).length, [normalizedStudents]);

  // Flatten all transactions / payment slips from normalized students
  const allTransactions = useMemo(() => {
    const list: any[] = [];
    normalizedStudents.forEach(student => {
      const history = (student as any).paymentHistory || [];
      history.forEach((tx: any, idx: number) => {
        list.push({
          id: tx.id || `tx-${student.id}-${idx}`,
          studentId: student.id,
          studentName: student.name,
          studentEmail: student.email,
          referralNumber: student.referralNumber || 'UNASSIGNED',
          amount: Number(tx.amount || 0),
          method: tx.method || 'ONLINE',
          status: tx.status || 'PAID',
          date: tx.date || (student as any).updatedAt || new Date().toISOString(),
          recordedBy: tx.recordedBy || 'Accounts Officer',
          remarks: tx.remarks || 'Consultancy installment',
          applicationId: tx.applicationId,
          universityName: tx.universityName,
          studentRef: student
        });
      });
    });
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [normalizedStudents]);

  // Aggregate monthly collections for Area Chart
  const monthlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const map: { [m: string]: { month: string; collected: number; projected: number } } = {};

    // Initial 6 months baseline
    const now = new Date();
    const monthList: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mName = months[d.getMonth()];
      monthList.push(mName);
      map[mName] = { month: mName, collected: 0, projected: 0 };
    }

    allTransactions.forEach(tx => {
      const d = new Date(tx.date);
      const mName = months[d.getMonth()];
      if (map[mName]) {
        map[mName].collected += tx.amount;
      }
    });

    students.forEach(st => {
      const d = new Date((st as any).createdAt || new Date());
      const mName = months[d.getMonth()];
      if (map[mName]) {
        map[mName].projected += ((st as any).totalFee ?? 0) / 3;
      }
    });

    return monthList.map(m => ({
      month: m,
      collected: map[m].collected,
      projected: Math.round(map[m].projected)
    }));
  }, [allTransactions, normalizedStudents]);

  // Breakdown by Consultant / Staff
  const consultantPerformance = useMemo(() => {
    const map: { [key: string]: { name: string; referral: string; totalRevenue: number; collected: number; pending: number; count: number } } = {};

    normalizedStudents.forEach(st => {
      const ref = st.referralNumber || 'Direct HQ';
      const staff = staffList.find(s => s.referralNumber === ref || s.id === st.assignedStaffId);
      const key = staff ? staff.name : ref;
      if (!map[key]) {
        map[key] = {
          name: key,
          referral: staff?.referralNumber || ref,
          totalRevenue: 0,
          collected: 0,
          pending: 0,
          count: 0
        };
      }
      const total = (st as any).totalFee ?? 0;
      const paid = (st as any).paidFee ?? 0;
      map[key].totalRevenue += total;
      map[key].collected += paid;
      map[key].pending += Math.max(0, total - paid);
      map[key].count += 1;
    });

    return Object.values(map).sort((a, b) => b.collected - a.collected);
  }, [normalizedStudents, staffList]);

  // Financial Audit Trail List (combines database activities of fee ledger updates + payment history logs)
  const financialAuditTrail = useMemo(() => {
    const list: Array<{ id: string; timestamp: string; studentName: string; actorName: string; actorRole: string; action: string; details: string; amount?: number }> = [];

    // From real activities stored in backend
    activities
      .filter((a: any) => a.action === 'FEE_LEDGER_UPDATE' || (a.details || a.description || '').toLowerCase().includes('fee') || (a.details || a.description || '').toLowerCase().includes('accounts'))
      .forEach((a: any) => {
        const text = a.details || a.description || '';
        list.push({
          id: a.id,
          timestamp: a.timestamp,
          studentName: a.metadata?.studentName || text.match(/for\s([A-Za-z\s]+):/)?.[1] || 'Student Record',
          actorName: a.actorName || a.userName || a.metadata?.actorName || 'Admin Accounts',
          actorRole: a.userRole || a.metadata?.actorRole || 'ADMIN',
          action: 'Fee Record Modified',
          details: text,
          amount: a.metadata?.newPaidFee
        });
      });

    // From student transaction history logs
    allTransactions.forEach(tx => {
      list.push({
        id: `audit-${tx.id}`,
        timestamp: tx.date,
        studentName: tx.studentName,
        actorName: tx.recordedBy || 'Accounts Officer',
        actorRole: tx.recordedBy?.includes('ADMIN') ? 'ADMIN' : 'ACCOUNTANT',
        action: 'Installment Deposited',
        details: `Recorded deposit of PKR ${tx.amount.toLocaleString()} via ${tx.method} (${tx.remarks || 'Receipt logged'})`,
        amount: tx.amount
      });
    });

    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activities, allTransactions]);

  const statusPieData = useMemo(() => [
    { name: 'Cleared / Paid', value: paidCount, color: '#10B981' },
    { name: 'Partial Deposited', value: partialCount, color: '#F59E0B' },
    { name: 'Pending Unpaid', value: pendingCount, color: '#EF4444' }
  ], [paidCount, partialCount, pendingCount]);

  // Office Expenses total
  const totalExpenses = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);
  const netAgencyProfit = useMemo(() => Math.max(0, overallPaidFee - totalExpenses), [overallPaidFee, totalExpenses]);

  // Consultant & Agent Commission Ledger (Hidden from consultants/agents - visible only to Admin/Accountant here)
  const commissionLedger = useMemo(() => {
    return consultantPerformance.map(cp => {
      // Standard 10% commission rule on collected consultancy fee
      const earnedCommission = Math.round(cp.collected * 0.10);
      const pendingCommission = Math.round(cp.pending * 0.10);
      return {
        ...cp,
        commissionRate: '10%',
        earnedCommission,
        pendingCommission,
        paidCommission: 0,
        payableBalance: earnedCommission
      };
    });
  }, [consultantPerformance]);

  // Filtered Students List
  const filteredStudents = useMemo(() => {
    return normalizedStudents.filter(item => {
      const total = (item as any).totalFee ?? 0;
      const paid = (item as any).paidFee ?? 0;
      const status = (item as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING');
      const method = (item as any).paymentMethod || 'ONLINE';

      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (methodFilter !== 'ALL' && method !== methodFilter) return false;
      return true;
    });
  }, [normalizedStudents, statusFilter, methodFilter]);

  // Export CSV summary of accounts
  const handleExportCSV = () => {
    const headers = ['Student Name', 'Email', 'Referral Code', 'Assigned Consultant', 'Total Fee (PKR)', 'Paid (PKR)', 'Balance (PKR)', 'Status', 'Payment Method'];
    const rows = filteredStudents.map(s => {
      const total = (s as any).totalFee ?? 0;
      const paid = (s as any).paidFee ?? 0;
      const rem = Math.max(0, total - paid);
      const staff = staffList.find(st => st.id === s.assignedStaffId || st.referralNumber === s.referralNumber);
      return [
        `"${s.name}"`,
        `"${s.email}"`,
        `"${s.referralNumber || 'UNASSIGNED'}"`,
        `"${staff?.name || 'Unassigned'}"`,
        total,
        paid,
        rem,
        (s as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING'),
        `"${(s as any).paymentMethod || 'ONLINE'}"`
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `i3global_accounts_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: Column<Student>[] = [
    {
      header: 'Student Name',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900">{item.name}</div>
          <div className="text-[11px] text-slate-400">{item.email}</div>
        </div>
      )
    },
    {
      header: 'Referral Code',
      accessor: (item) => <ReferralBadge code={item.referralNumber || 'UNASSIGNED'} showCopy={false} />
    },
    {
      header: 'Assigned Consultant',
      accessor: (item) => {
        const staff = staffList.find(s => s.id === item.assignedStaffId || s.referralNumber === item.referralNumber);
        return staff ? (
          <div>
            <div className="font-medium text-slate-800 text-xs">{staff.name}</div>
            <div className="text-[10px] text-slate-400">{staff.office}</div>
          </div>
        ) : (
          <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
            Unassigned
          </span>
        );
      }
    },
    {
      header: 'Total Consultancy Fee',
      accessor: (item) => (
        <span className="font-mono text-xs font-semibold text-slate-800">
          PKR {((item as any).totalFee ?? 0).toLocaleString()}
        </span>
      )
    },
    {
      header: 'Paid Amount',
      accessor: (item) => (
        <span className="font-mono text-xs font-semibold text-emerald-600">
          PKR {((item as any).paidFee ?? 0).toLocaleString()}
        </span>
      )
    },
    {
      header: 'Remaining Balance',
      accessor: (item) => {
        const total = (item as any).totalFee ?? 0;
        const paid = (item as any).paidFee ?? 0;
        const rem = Math.max(0, total - paid);
        return (
          <span className={`font-mono text-xs font-semibold ${rem > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
            PKR {rem.toLocaleString()}
          </span>
        );
      }
    },
    {
      header: 'Payment Status',
      accessor: (item) => {
        const total = (item as any).totalFee ?? 0;
        const paid = (item as any).paidFee ?? 0;
        const status = (item as any).paymentStatus || (total > 0 && paid >= total ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING');

        if (status === 'PAID') {
          return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Paid in Full</span>;
        }
        if (status === 'PARTIAL') {
          return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">Partial Payment</span>;
        }
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-100 text-rose-800">Pending Payment</span>;
      }
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          {/* Update Fee Button */}
          <button
            onClick={() => handleOpenFeeModal(item)}
            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg flex items-center gap-1 border border-indigo-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
            title="Update Consultancy Fee & Deposit"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Update</span>
          </button>

          {/* Fee History & Download Slip Button */}
          <button
            onClick={() => handleOpenHistoryModal(item)}
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg flex items-center gap-1 border border-slate-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
            title="View Fee History & Slips"
          >
            <History className="w-3.5 h-3.5 text-blue-600" />
            <span>History</span>
          </button>

          {/* Direct Print / Download Latest Slip */}
          <button
            onClick={() => generateFeeReceiptPdf(item)}
            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg flex items-center gap-1 border border-emerald-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
            title="Download / Print Official Fee Slip (PDF)"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Delete Student Account Record */}
          <button
            onClick={() => handleDeleteStudentFee(item)}
            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-lg flex items-center gap-1 border border-rose-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
            title="Delete Student Fee Record"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    }
  ];

  if (!isAccountant) {
    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">HR, Payroll &amp; Finance Ledger</h1>
            <p className="text-xs text-slate-500 mt-1">
              Financial revenue, payroll salaries, advances &amp; P&amp;L are restricted to <strong>Super Admin</strong> and <strong>Accountant</strong>.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold w-fit">
            Super Admin / Accountant Only
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {['Projected Revenue', 'Collected Revenue', 'Pending Receivables'].map(label => (
            <div key={label} className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</div>
              <div className="text-2xl font-black text-slate-400 font-mono mt-1">PKR 0</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full max-w-full overflow-hidden">
      {/* Header with Title and Action Tabs */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20 shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Finance & Accounts Ledger
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Fiscal Live
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Centralized financial management: revenue projections, fee collection, installment slips, and consultant commission tracking.
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={handleExportCSV}
            className="text-xs bg-white text-slate-700 border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 shadow-2xs font-semibold px-3 py-2 rounded-xl shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </Button>
        </div>

        {/* View Switcher Tabs - Flex-wrap with proper responsive gap */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
          <div className="p-1.5 bg-slate-100/90 rounded-2xl flex items-center gap-1.5 border border-slate-200/80 text-xs font-semibold flex-wrap w-full sm:w-auto shadow-inner">
            <button
              onClick={() => setActiveAccountTab('overview')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'overview'
                ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Overview & Analytics</span>
            </button>

            <button
              onClick={() => setActiveAccountTab('students')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'students'
                ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
            >
              <Wallet className="w-3.5 h-3.5 text-blue-600" />
              <span>Student Ledgers</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${activeAccountTab === 'students' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-700'
                }`}>
                {students.length}
              </span>
            </button>

            <button
              onClick={() => setActiveAccountTab('transactions')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'transactions'
                ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
            >
              <Receipt className="w-3.5 h-3.5 text-emerald-600" />
              <span>All Slips / Receipts</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${activeAccountTab === 'transactions' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
                }`}>
                {allTransactions.length}
              </span>
            </button>

            <button
              onClick={() => setActiveAccountTab('consultants')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'consultants'
                ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
            >
              <Layers className="w-3.5 h-3.5 text-purple-600" />
              <span>By Consultant</span>
            </button>

            <button
              onClick={() => setActiveAccountTab('audit')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'audit'
                ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Financial Audit Trail</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${activeAccountTab === 'audit' ? 'bg-teal-100 text-teal-700' : 'bg-slate-200 text-slate-700'
                }`}>
                {financialAuditTrail.length}
              </span>
            </button>

            <button
              onClick={() => setActiveAccountTab('commission')}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'commission'
                ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
            >
              <Percent className="w-3.5 h-3.5 text-amber-600" />
              <span>Agent Commissions</span>
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-[9px] text-amber-800 font-black border border-amber-200/60">
                Admin Only
              </span>
            </button>

            {isAccountant && (
              <button
                onClick={() => setActiveAccountTab('expenses')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'expenses'
                  ? 'bg-white text-rose-700 shadow-sm border border-rose-100/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
              >
                <Building className="w-3.5 h-3.5 text-rose-500" />
                <span>Office Expenses & P&L</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${activeAccountTab === 'expenses' ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-700'
                  }`}>
                  {expenses.length}
                </span>
              </button>
            )}

            {isAccountant && (
              <button
                onClick={() => setActiveAccountTab('payroll')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'payroll'
                  ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
              >
                <Banknote className="w-3.5 h-3.5 text-indigo-600" />
                <span>Salary &amp; Advances</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${activeAccountTab === 'payroll' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-700'
                  }`}>
                  {payrollSalaries.length}
                </span>
              </button>
            )}

            {isAccountant && (
              <button
                onClick={() => setActiveAccountTab('univ_commissions')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold ${activeAccountTab === 'univ_commissions'
                  ? 'bg-white text-emerald-700 shadow-sm border border-emerald-100/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
              >
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Univ. Commissions &amp; Refunds</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${activeAccountTab === 'univ_commissions' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
                  }`}>
                  {univCommissions.length + feeRefunds.length}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Financial KPI Metric Cards (Expenses & Overhead shown exclusively to Accountant) */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAccountant ? 'lg:grid-cols-5' : 'lg:grid-cols-3'} gap-3.5`}>
        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50/60 rounded-bl-full pointer-events-none -mr-4 -mt-4 transition-transform group-hover:scale-110" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Projected Revenue</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">PKR {overallTotalFee.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-2">
            <span className="font-semibold text-blue-600">{students.length}</span> students in pipeline
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-emerald-100/80 shadow-2xs relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50/60 rounded-bl-full pointer-events-none -mr-4 -mt-4 transition-transform group-hover:scale-110" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Total Fee Collected</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black text-emerald-600 tracking-tight">PKR {overallPaidFee.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold mt-2">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>{recoveryRate}%</span>
            <span className="text-slate-400 font-normal">({paidCount} Cleared in full)</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-amber-100/80 shadow-2xs relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50/60 rounded-bl-full pointer-events-none -mr-4 -mt-4 transition-transform group-hover:scale-110" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Pending Balance</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black text-amber-600 tracking-tight">PKR {overallRemainingFee.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-[11px] text-amber-700 mt-2 font-medium">
            <span>{partialCount} Partial</span>
            <span className="text-slate-300">•</span>
            <span>{pendingCount} Pending</span>
          </div>
        </div>

        {isAccountant && (
          <>
            <div className="p-4 bg-white rounded-2xl border border-rose-100/80 shadow-2xs relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50/60 rounded-bl-full pointer-events-none -mr-4 -mt-4 transition-transform group-hover:scale-110" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">Expenses & Overhead</span>
                <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                  <ArrowDownLeft className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xl font-black text-rose-600 tracking-tight">PKR {totalExpenses.toLocaleString()}</div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-2">
                <span>{expenses.length} expense vouchers</span>
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-indigo-100/80 shadow-2xs relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50/60 rounded-bl-full pointer-events-none -mr-4 -mt-4 transition-transform group-hover:scale-110" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">Net Retained Profit</span>
                <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                  <Wallet className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xl font-black text-indigo-600 tracking-tight">PKR {netAgencyProfit.toLocaleString()}</div>
              <div className="flex items-center gap-1 text-[11px] text-indigo-700 mt-2 font-medium">
                <span>Collected minus Expenses</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* VIEW 1: Overview & Analytics (Visual Graphs & Charts + Cashbook + Overdue Alerts) */}
      {activeAccountTab === 'overview' && (
        <div className="space-y-6">
          <CashbookAndPnLPanel
            students={normalizedStudents}
            expenses={expenses}
            payrollSalaries={payrollSalaries}
            payrollAdvances={payrollAdvances}
            commissions={univCommissions}
            refunds={feeRefunds}
            openingBalances={openingBalances}
            onRefreshFinance={fetchFinanceData}
          />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart 1: Monthly Fee Collection vs Target Area Chart */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-emerald-600" /> Monthly Revenue & Collection Flow (PKR)
                  </h3>
                  <p className="text-[11px] text-slate-400">Total received installments vs target consultancy forecast</p>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  Last 6 Months
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCollected" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="colorProjected" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="#94A3B8"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(val) => `Rs ${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(val: any) => [`PKR ${Number(val).toLocaleString()}`, '']}
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Area
                      type="monotone"
                      name="Projected Target"
                      dataKey="projected"
                      stroke="#6366F1"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorProjected)"
                    />
                    <Area
                      type="monotone"
                      name="Actual Collected"
                      dataKey="collected"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorCollected)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Student Fee Recovery Status (Donut Chart) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <PieIcon className="w-4 h-4 text-indigo-600" /> Payment Recovery Status
                </h3>
                <p className="text-[11px] text-slate-400">Total client count by installment health</p>
              </div>

              <div className="h-52 w-full flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                    >
                      {statusPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => [`${val} Students`, 'Count']}
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text in Donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-black text-slate-800">{recoveryRate}%</span>
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Cleared</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                {statusPieData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-slate-600 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span>{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-800">{item.value} std ({students.length > 0 ? ((item.value / students.length) * 100).toFixed(0) : 0}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Performance & Recent Slips Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Consultant Performance Bar Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-blue-600" /> Revenue Collection by Consultant / Desk
                  </h3>
                  <p className="text-[11px] text-slate-400">Comparing recovered fees vs remaining pipeline balance</p>
                </div>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={consultantPerformance.slice(0, 5)} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} tickFormatter={(val) => `Rs ${(val / 1000).toFixed(0)}k`} />
                    <Tooltip
                      formatter={(val: any) => [`PKR ${Number(val).toLocaleString()}`, '']}
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="collected" name="Recovered Fee" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pending" name="Pending Balance" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Slips / Live Transaction Stream */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-emerald-600" /> Recent Payment Deposits
                  </h3>
                  <p className="text-[11px] text-slate-400">Live payment feed with instant PDF generation</p>
                </div>
                <button
                  onClick={() => setActiveAccountTab('transactions')}
                  className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  View All ({allTransactions.length}) <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2.5 overflow-y-auto max-h-60 pr-1">
                {allTransactions.slice(0, 5).map((tx, idx) => (
                  <div
                    key={tx.id || idx}
                    className="p-3 bg-slate-50/70 hover:bg-slate-100/70 rounded-xl border border-slate-100 flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                        ₨
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                          {tx.studentName}
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                            {tx.referralNumber}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {new Date(tx.date).toLocaleDateString('en-GB')} • {tx.method} • {tx.remarks}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-600 text-xs">
                        PKR {tx.amount.toLocaleString()}
                      </span>
                      <button
                        onClick={() => generateFeeReceiptPdf(tx.studentRef, tx)}
                        className="p-1 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition-colors cursor-pointer"
                        title="Download Receipt PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {allTransactions.length === 0 && (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    No individual deposit transactions recorded yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: Student Ledgers (Filtered DataTable with Search & Status Filters) */}
      {activeAccountTab === 'students' && (
        <div className="space-y-4">
          {/* Quick Filters Header */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200/80">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="font-bold text-slate-600 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-indigo-600" /> Filter by Status:
              </span>
              {(['ALL', 'PAID', 'PARTIAL', 'PENDING'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${statusFilter === st
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  {st === 'ALL' ? 'All Students' : st === 'PAID' ? 'Fully Paid' : st === 'PARTIAL' ? 'Partial' : 'Pending'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Payment Mode:</span>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
              >
                <option value="ALL">All Methods</option>
                <option value="ONLINE">Online Bank Transfer</option>
                <option value="CASH">Cash Deposit</option>
                <option value="CHEQUE">Bank Cheque / Pay Order</option>
              </select>
            </div>
          </div>

          <DataTable
            columns={columns}
            data={filteredStudents}
            keyExtractor={(item) => item.id}
            searchField={(item) => `${item.name} ${item.email} ${item.referralNumber}`}
            searchPlaceholder="Search student name, email, or consultant referral code..."
          />
        </div>
      )}

      {/* VIEW 3: All Slips & Receipts Ledger Table */}
      {activeAccountTab === 'transactions' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" /> Master Transaction & Receipt Registry
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Every fee deposit logged across all students with instant voucher print, edit details, and removal options.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search receipt, student or ref..."
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48 sm:w-64"
              />
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                {allTransactions.length} Total Receipts
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Voucher #</th>
                  <th className="px-4 py-3 font-bold">Date & Time</th>
                  <th className="px-4 py-3 font-bold">Student Name</th>
                  <th className="px-4 py-3 font-bold">Consultant REF</th>
                  <th className="px-4 py-3 font-bold">Purpose / App</th>
                  <th className="px-4 py-3 font-bold">Mode</th>
                  <th className="px-4 py-3 font-bold">Amount Paid</th>
                  <th className="px-4 py-3 font-bold text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allTransactions
                  .filter(tx => !txSearch || `${tx.studentName} ${tx.studentEmail} ${tx.referralNumber} ${tx.id}`.toLowerCase().includes(txSearch.toLowerCase()))
                  .map((tx, idx) => {
                    const voucherNum = tx.id ? tx.id.replace(/^pay-|^tx-/, '').substring(0, 8).toUpperCase() : `VCH-${idx + 1}`;
                    return (
                      <tr key={tx.id || idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-indigo-600">#{voucherNum}</td>
                        <td className="px-4 py-3 text-slate-600">{new Date(tx.date).toLocaleDateString('en-GB')}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{tx.studentName}</div>
                          <div className="text-[10px] text-slate-400">{tx.studentEmail}</div>
                        </td>
                        <td className="px-4 py-3">
                          <ReferralBadge code={tx.referralNumber} showCopy={false} />
                        </td>
                        <td className="px-4 py-3">
                          {tx.applicationId ? (
                            <div>
                              <span className="font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] border border-blue-200">
                                {tx.applicationId}
                              </span>
                              {tx.universityName && (
                                <div className="text-[10px] text-slate-500 font-medium truncate max-w-[180px] mt-0.5">
                                  {tx.universityName}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-500 italic">General Package</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {tx.method}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-emerald-600">
                          PKR {tx.amount.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right pr-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => generateFeeReceiptPdf(tx.studentRef, tx)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold border border-emerald-200 flex items-center gap-1 cursor-pointer transition-colors shadow-2xs hover:scale-105 active:scale-95"
                              title="Download Official PDF Slip"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Slip</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenFeeModal(tx.studentRef)}
                              className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                              title="Edit Student Account & Fee"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTransaction(tx)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                              title="Delete this Receipt Slip"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                {allTransactions.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">
                      No deposit transactions logged yet. When you update fee installments, they will appear here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 5: Financial Audit Trail (Who updated what and when) */}
      {activeAccountTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-600" /> Financial Audit Trail & Ledger Mutation History
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Every fee adjustment, installment logged, actor name, role, and exact timestamp.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search audit events..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48 sm:w-60"
              />
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 whitespace-nowrap">
                {financialAuditTrail.length} Logged Events
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Event Time</th>
                  <th className="px-4 py-3 font-bold">Client / Student</th>
                  <th className="px-4 py-3 font-bold">Action Taken</th>
                  <th className="px-4 py-3 font-bold">Authorized By</th>
                  <th className="px-4 py-3 font-bold">System Role</th>
                  <th className="px-4 py-3 font-bold">Audit Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {financialAuditTrail
                  .filter(ev => !auditSearch || `${ev.studentName} ${ev.actorName} ${ev.action} ${ev.details}`.toLowerCase().includes(auditSearch.toLowerCase()))
                  .map((ev, idx) => (
                    <tr key={ev.id || idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {new Date(ev.timestamp).toLocaleString('en-GB')}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{ev.studentName}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {ev.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{ev.actorName}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${ev.actorRole.toLowerCase().includes('admin')
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-amber-100 text-amber-800'
                          }`}>
                          {ev.actorRole}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-[11px] max-w-md">
                        {ev.details}
                      </td>
                    </tr>
                  ))}
                {financialAuditTrail.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      No financial mutation audits recorded yet. When updates occur, they will appear here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 6: Consultant & Agent Commission Tracker (Internal View) */}
      {activeAccountTab === 'commission' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Percent className="w-4 h-4 text-amber-600" /> Consultant & Referral Partner Commission Ledger
                </h3>
                <span className="text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded border border-rose-200 flex items-center gap-1">
                  <EyeOff className="w-3 h-3" /> Private: Admin & Accounts Exclusive
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Internal commission calculation based on 10% standard payout on recovered fees (hidden from staff/agents).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search partner or ref..."
                value={commissionSearch}
                onChange={(e) => setCommissionSearch(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44 sm:w-56"
              />
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                {commissionLedger.length} Active Partners
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Partner Name</th>
                  <th className="px-4 py-3 font-bold">Referral ID</th>
                  <th className="px-4 py-3 font-bold">Clients</th>
                  <th className="px-4 py-3 font-bold">Recovered Fee</th>
                  <th className="px-4 py-3 font-bold">Commission Rate</th>
                  <th className="px-4 py-3 font-bold">Earned Commission</th>
                  <th className="px-4 py-3 font-bold">Pending on Pipeline</th>
                  <th className="px-4 py-3 font-bold text-right pr-4">Status & Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {commissionLedger
                  .filter(c => !commissionSearch || `${c.name} ${c.referral}`.toLowerCase().includes(commissionSearch.toLowerCase()))
                  .map((c, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 font-bold text-slate-900">{c.name}</td>
                      <td className="px-4 py-3">
                        <ReferralBadge code={c.referral} showCopy={false} />
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{c.count}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-800">
                        PKR {c.collected.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-indigo-600">{c.commissionRate}</td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-600">
                        PKR {c.earnedCommission.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-amber-600">
                        PKR {c.pendingCommission.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Accrued
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveAccountTab('students');
                              setStatusFilter('ALL');
                            }}
                            className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-lg border border-indigo-200 transition-colors cursor-pointer"
                            title="View students referred by this partner"
                          >
                            View Ledgers
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 7: Office Expenses & Profit & Loss Statement (Accountant Only) */}
      {activeAccountTab === 'expenses' && isAccountant && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-rose-500" /> Agency Operational Expenses & Cash Outflow
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Track office rent, courier charges, utilities, and marketing spends with edit and delete controls.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Search expense title or category..."
                value={expenseSearch}
                onChange={(e) => setExpenseSearch(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44 sm:w-60"
              />
              {expenses.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    if (!window.confirm('Clear all operational expenses and reset to PKR 0?')) return;
                    try {
                      await apiClient.delete('/finance/expenses');
                      setExpenses([]);
                      try { localStorage.removeItem('i3_office_expenses'); } catch {}
                    } catch (err: any) {
                      alert(err?.message || 'Failed to clear expenses');
                    }
                  }}
                  className="text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  Clear All
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  exportToCsv(
                    `i3-office-expenses-${new Date().toISOString().split('T')[0]}.csv`,
                    ['Date', 'Title', 'Category', 'Method', 'Paid By', 'Amount (PKR)'],
                    expenses.map(ex => [ex.date, ex.title, ex.category, ex.method, ex.paidBy, ex.amount])
                  )
                }
                className="text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5 mr-1" /> Export CSV
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setEditingExpense(null);
                  setNewExpenseForm({
                    title: '',
                    category: 'Office Supplies',
                    amount: '',
                    method: 'CASH',
                    paidBy: currentUser?.name || 'Accounts Desk'
                  });
                  setIsExpenseModalOpen(true);
                }}
                className="text-xs bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 shadow-sm whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record New Expense</span>
              </Button>
            </div>
          </div>

          {/* Quick Expense Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400">Total Collected Revenue</span>
              <div className="text-base font-black text-emerald-600">PKR {overallPaidFee.toLocaleString()}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400">Total Expenses Logged</span>
              <div className="text-base font-black text-rose-600">PKR {totalExpenses.toLocaleString()}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400">Net Retained Profit</span>
              <div className="text-base font-black text-indigo-600">PKR {netAgencyProfit.toLocaleString()}</div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Expense Title</th>
                  <th className="px-4 py-3 font-bold">Category</th>
                  <th className="px-4 py-3 font-bold">Date</th>
                  <th className="px-4 py-3 font-bold">Disbursed By</th>
                  <th className="px-4 py-3 font-bold">Payment Mode</th>
                  <th className="px-4 py-3 font-bold">Amount</th>
                  <th className="px-4 py-3 font-bold text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses
                  .filter(exp => !expenseSearch || `${exp.title} ${exp.category} ${exp.paidBy}`.toLowerCase().includes(expenseSearch.toLowerCase()))
                  .map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 font-bold text-slate-900">{exp.title}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border">
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{exp.date}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">{exp.paidBy}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {exp.method}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-rose-600">
                        PKR {exp.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditExpense(exp)}
                            className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                            title="Edit this expense voucher"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id, exp.title)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                            title="Delete expense voucher"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                {expenses.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No operational expenses recorded yet. Click "Record New Expense" to log overheads.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {activeAccountTab === 'consultants' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" /> Consultant Financial Accounts & Portfolio Breakdown
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Financial breakdown per Education Consultant and Referral Partner desk.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search consultant or desk..."
                value={consultantSearch}
                onChange={(e) => setConsultantSearch(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44 sm:w-60"
              />
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">
                {consultantPerformance.length} Desks
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Consultant / Desk</th>
                  <th className="px-4 py-3 font-bold">Referral ID</th>
                  <th className="px-4 py-3 font-bold">Assigned Clients</th>
                  <th className="px-4 py-3 font-bold">Gross Portfolio</th>
                  <th className="px-4 py-3 font-bold">Recovered Amount</th>
                  <th className="px-4 py-3 font-bold">Pending Receivables</th>
                  <th className="px-4 py-3 font-bold">Recovery %</th>
                  <th className="px-4 py-3 font-bold text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consultantPerformance
                  .filter(item => !consultantSearch || `${item.name} ${item.referral}`.toLowerCase().includes(consultantSearch.toLowerCase()))
                  .map((item, idx) => {
                    const recPct = item.totalRevenue > 0 ? ((item.collected / item.totalRevenue) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-900">{item.name}</td>
                        <td className="px-4 py-3">
                          <ReferralBadge code={item.referral} showCopy={false} />
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-700">{item.count} students</td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-800">
                          PKR {item.totalRevenue.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-emerald-600">
                          PKR {item.collected.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-amber-600">
                          PKR {item.pending.toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, Number(recPct))}%` }} />
                            </div>
                            <span className="font-bold text-slate-700 text-[11px]">{recPct}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right pr-4">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveAccountTab('students');
                              setStatusFilter('ALL');
                            }}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold rounded-lg border border-indigo-200 transition-colors cursor-pointer"
                            title="View students assigned to this consultant"
                          >
                            View Students
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Update Fee Details */}
      {selectedStudent && (
        <Modal
          isOpen={isFeeModalOpen}
          onClose={() => setIsFeeModalOpen(false)}
          title={`Update Fee: ${selectedStudent.name}`}
          subtitle={`Referral Code: ${selectedStudent.referralNumber || 'UNASSIGNED'} • Destination: ${selectedStudent.country || 'International'}`}
          maxWidth="lg"
        >
          <form onSubmit={handleFeeSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Total Consultancy Package (PKR) *</label>
                <input
                  type="number"
                  required
                  value={feeForm.totalFee}
                  onChange={(e) => setFeeForm({ ...feeForm, totalFee: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Already Paid Amount (PKR)</label>
                <input
                  type="number"
                  value={feeForm.paidFee}
                  onChange={(e) => setFeeForm({ ...feeForm, paidFee: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* New Deposit Input */}
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5">
              <span className="font-bold text-emerald-900 flex items-center gap-1.5 text-xs">
                <Plus className="w-4 h-4 text-emerald-600" /> Record New Payment Installment
              </span>

              {/* Application Selection Dropdown */}
              <div>
                <label className="block font-bold text-emerald-900 text-[11px] mb-1">
                  Select Application / Purpose *
                </label>
                <select
                  value={feeForm.selectedApplicationId}
                  onChange={(e) => setFeeForm({ ...feeForm, selectedApplicationId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl font-medium text-slate-800 text-xs shadow-2xs"
                >
                  <option value="">General Consultancy / Package Fee (All Applications)</option>
                  {getStudentApplications(selectedStudent).map((app) => (
                    <option key={app.id} value={app.applicationId || app.id}>
                      🎯 {app.applicationId || app.id} — {app.universityName} ({app.programName})
                    </option>
                  ))}
                </select>
                {getStudentApplications(selectedStudent).length === 0 && (
                  <span className="text-[10px] text-slate-400 mt-0.5 block italic">
                    Note: No separate course applications logged for this student yet. Fee is recorded under general package.
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-emerald-800 text-[11px] mb-1">New Installment Amount (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter deposit amount e.g. 50000"
                    value={feeForm.recentInstallment || ''}
                    onChange={(e) => setFeeForm({ ...feeForm, recentInstallment: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-emerald-800 text-[11px] mb-1">Payment Method</label>
                  <select
                    value={feeForm.paymentMethod}
                    onChange={(e) => setFeeForm({ ...feeForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl"
                  >
                    <option value="ONLINE">Online Bank Transfer / Wire</option>
                    <option value="CASH">Cash Deposit</option>
                    <option value="CHEQUE">Bank Cheque / Pay Order</option>
                  </select>
                </div>
              </div>

              {/* Deposit Bank Account & Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-emerald-800 text-[11px] mb-1">Deposit Into Account / Vault</label>
                  <select
                    value={feeForm.depositAccount}
                    onChange={(e) => setFeeForm({ ...feeForm, depositAccount: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-medium"
                  >
                    <option value="Meezan Bank - Current A/C (0201010892)">Meezan Bank - Current A/C (0201010892)</option>
                    <option value="HBL - Corporate A/C (1094790123)">HBL - Corporate A/C (1094790123)</option>
                    <option value="Bank Alfalah - Business A/C (55210984)">Bank Alfalah - Business A/C (55210984)</option>
                    <option value="Office Petty Cash Drawer">Office Petty Cash (Cash in Hand)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-emerald-800 text-[11px] mb-1">Next Installment Due Date (Optional)</label>
                  <input
                    type="date"
                    value={feeForm.dueDate}
                    onChange={(e) => setFeeForm({ ...feeForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-emerald-800 text-[11px] mb-1">Deposit Remark / Receipt Note (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Initial Visa File Processing advance paid in Meezan Bank"
                  value={feeForm.remarks}
                  onChange={(e) => setFeeForm({ ...feeForm, remarks: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl"
                />
              </div>
            </div>

            {/* Live Calculated Balances */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500 block text-[10px]">Total After This Deposit:</span>
                <span className="font-bold text-emerald-600">
                  PKR {(Number(feeForm.paidFee) + Number(feeForm.recentInstallment || 0)).toLocaleString()}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block text-[10px]">Calculated Remaining Balance:</span>
                <span className="font-mono font-bold text-amber-600">
                  PKR {Math.max(0, Number(feeForm.totalFee) - (Number(feeForm.paidFee) + Number(feeForm.recentInstallment || 0))).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => generateFeeReceiptPdf(selectedStudent)}
                className="text-emerald-700 border-emerald-300 hover:bg-emerald-50 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Print / Save Slip
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setIsFeeModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save & Update Ledger</Button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: Fee History & PDF Slips */}
      {selectedStudent && (
        <Modal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          title={`Fee Payment History & Slips: ${selectedStudent.name}`}
          subtitle={`Referral: ${selectedStudent.referralNumber || 'UNASSIGNED'} • Destination: ${selectedStudent.country || 'Overseas'}`}
          maxWidth="2xl"
        >
          <div className="space-y-4 text-xs">
            {/* Header Summary */}
            <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 border rounded-xl">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Package</span>
                <span className="text-sm font-bold text-slate-800">
                  PKR {Number((selectedStudent as any).totalFee ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Paid</span>
                <span className="text-sm font-bold text-emerald-600">
                  PKR {Number((selectedStudent as any).paidFee ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Balance Remaining</span>
                <span className="text-sm font-bold text-amber-600">
                  PKR {Math.max(0, Number((selectedStudent as any).totalFee ?? 0) - Number((selectedStudent as any).paidFee ?? 0)).toLocaleString()}
                </span>
              </div>
            </div>

            {/* History Table */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-slate-800 text-xs">Individual Transaction Slips</span>
                <button
                  type="button"
                  onClick={() => generateFeeReceiptPdf(selectedStudent)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Print Consolidated Slip
                </button>
              </div>

              {((selectedStudent as any).paymentHistory && (selectedStudent as any).paymentHistory.length > 0) ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-[11px]">
                      <tr>
                        <th className="px-3 py-2.5 font-bold">Receipt #</th>
                        <th className="px-3 py-2.5 font-bold">Date & Time</th>
                        <th className="px-3 py-2.5 font-bold">Application / Purpose</th>
                        <th className="px-3 py-2.5 font-bold">Method</th>
                        <th className="px-3 py-2.5 font-bold">Amount</th>
                        <th className="px-3 py-2.5 font-bold text-right pr-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedStudent as any).paymentHistory.map((item: any, idx: number) => {
                        const recNum = item.id ? item.id.replace(/^pay-/, '').substring(0, 8).toUpperCase() : `REC-${idx + 1}`;
                        const itemDate = item.date ? new Date(item.date).toLocaleDateString('en-GB') : 'Recent';
                        return (
                          <tr key={item.id || idx} className="hover:bg-slate-50/60">
                            <td className="px-3 py-2.5 font-mono font-bold text-indigo-600">#{recNum}</td>
                            <td className="px-3 py-2.5 text-slate-600">{itemDate}</td>
                            <td className="px-3 py-2.5">
                              {item.applicationId ? (
                                <div>
                                  <span className="font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] border border-blue-200">
                                    {item.applicationId}
                                  </span>
                                  {item.universityName && (
                                    <div className="text-[10px] text-slate-500 font-medium truncate max-w-[180px] mt-0.5">
                                      {item.universityName}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">Package Fee</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                {item.method || 'ONLINE'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-mono font-bold text-emerald-600">
                              PKR {Number(item.amount || 0).toLocaleString()}
                            </td>
                            <td className="px-3 py-2.5 text-right pr-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => generateFeeReceiptPdf(selectedStudent, item)}
                                  className="px-2 py-1 rounded bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-[11px] font-bold border border-slate-200 hover:border-emerald-200 flex items-center gap-1 cursor-pointer transition-colors shadow-2xs hover:scale-105 active:scale-95"
                                  title="Download PDF Slip for this transaction"
                                >
                                  <Download className="w-3 h-3 text-emerald-600" />
                                  <span>Slip</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTransaction({ ...item, studentId: selectedStudent.id, studentName: selectedStudent.name })}
                                  className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded border border-rose-200 transition-colors cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                  title="Delete this installment voucher"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center border border-dashed rounded-xl bg-slate-50 space-y-2">
                  <Clock className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="text-slate-500 font-medium">No individual transaction records logged yet.</p>
                  <p className="text-[11px] text-slate-400">
                    Current recorded paid amount: <strong>PKR {Number((selectedStudent as any).paidFee ?? 0).toLocaleString()}</strong>
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => generateFeeReceiptPdf(selectedStudent)}
                    className="mt-2 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" /> Download Current Balance Slip
                  </Button>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsHistoryModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: Record / Edit Office Expense (Accountant Exclusive) */}
      {isAccountant && (
        <Modal
          isOpen={isExpenseModalOpen}
          onClose={() => {
            setIsExpenseModalOpen(false);
            setEditingExpense(null);
          }}
          title={editingExpense ? "Edit Operational Expense Voucher" : "Record Operational Office Expense"}
          subtitle="Log operational overheads to maintain accurate agency net profit & loss ledger"
          maxWidth="md"
        >
          <form onSubmit={handleSaveExpense} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expense Description / Purpose *</label>
              <input
                type="text"
                required
                placeholder="e.g. November Internet Bill, Visa courier, Client Lunch"
                value={newExpenseForm.title}
                onChange={(e) => setNewExpenseForm({ ...newExpenseForm, title: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Category *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomCategory(!isCustomCategory);
                      if (!isCustomCategory) {
                        setCustomCategoryInput('');
                      }
                    }}
                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                  >
                    {isCustomCategory ? "← Select List" : "+ Add Custom Category"}
                  </button>
                </div>

                {isCustomCategory ? (
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="Type new custom category name..."
                    value={customCategoryInput}
                    onChange={(e) => setCustomCategoryInput(e.target.value)}
                    className="w-full px-3 py-2 border border-indigo-400 bg-indigo-50/30 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                ) : (
                  <select
                    value={newExpenseForm.category}
                    onChange={(e) => {
                      if (e.target.value === '__CUSTOM__') {
                        setIsCustomCategory(true);
                        setCustomCategoryInput('');
                      } else {
                        setNewExpenseForm({ ...newExpenseForm, category: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    {expenseCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__CUSTOM__">+ Add Custom Category...</option>
                  </select>
                )}
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (PKR) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 15000"
                  value={newExpenseForm.amount}
                  onChange={(e) => setNewExpenseForm({ ...newExpenseForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={newExpenseForm.method}
                  onChange={(e) => setNewExpenseForm({ ...newExpenseForm, method: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="CASH">Cash in Hand</option>
                  <option value="ONLINE">Online Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Authorized / Paid By</label>
                <input
                  type="text"
                  value={newExpenseForm.paidBy}
                  onChange={(e) => setNewExpenseForm({ ...newExpenseForm, paidBy: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsExpenseModalOpen(false);
                  setEditingExpense(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-rose-600 hover:bg-rose-700 text-white">
                {editingExpense ? "Update Voucher" : "Save Expense Voucher"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* TAB: UNIVERSITY COMMISSIONS & FEE REFUNDS (Accountant / Super Admin Only) */}
      {isAccountant && activeAccountTab === 'univ_commissions' && (
        <UnivCommissionsAndRefundsTab
          commissions={univCommissions}
          refunds={feeRefunds}
          students={normalizedStudents}
          onRefreshFinance={fetchFinanceData}
        />
      )}

      {/* TAB: SALARY & ADVANCES PAYROLL SYSTEM (Accountant Only) */}
      {isAccountant && activeAccountTab === 'payroll' && (
        <div className="space-y-6">
          {/* Payroll KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {payrollShowAllMonths ? 'Total Payroll (All)' : `Payroll (${payrollMonthFilter})`}
                </span>
                <Banknote className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-xl font-black text-slate-900">PKR {payrollKPIs.totalPayable.toLocaleString()}</div>
              <p className="text-[11px] text-slate-500 mt-1">{filteredPayrollSalaries.length} employee record(s)</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Salaries Paid</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-xl font-black text-emerald-700">PKR {payrollKPIs.totalPaid.toLocaleString()}</div>
              <p className="text-[11px] text-slate-500 mt-1">Disbursed to staff</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Payable</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-xl font-black text-amber-600">PKR {payrollKPIs.pendingPayable.toLocaleString()}</div>
              <p className="text-[11px] text-slate-500 mt-1">Remaining balance due</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Unrecovered Advances</span>
                <AlertCircle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-xl font-black text-rose-600">PKR {payrollKPIs.activeAdvances.toLocaleString()}</div>
              <p className="text-[11px] text-slate-500 mt-1">Pending salary deductions</p>
            </div>
          </div>

          {/* Filter & Action Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                <input
                  type="month"
                  value={payrollMonthFilter}
                  disabled={payrollShowAllMonths}
                  onChange={(e) => setPayrollMonthFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-700 focus:outline-none disabled:opacity-50"
                />
              </div>

              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={payrollShowAllMonths}
                  onChange={(e) => setPayrollShowAllMonths(e.target.checked)}
                  className="accent-indigo-600"
                />
                <span>All Months History</span>
              </label>

              <select
                value={payrollStaffFilter}
                onChange={(e) => setPayrollStaffFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 font-semibold text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Employees ({staffList.length})</option>
                {staffList.map(st => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.referralNumber || st.designation})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  exportToCsv(
                    `i3-payroll-${payrollShowAllMonths ? 'all' : payrollMonthFilter}.csv`,
                    ['Slip #', 'Employee', 'Month', 'Base Salary', 'Bonus', 'Advance Deducted', 'Net Payable', 'Paid Amount', 'Status'],
                    filteredPayrollSalaries.map(r => [r.slipNumber, r.staffName, r.month, r.baseSalary, r.bonus, r.advanceDeducted, r.netPayable, r.paidAmount, r.status])
                  )
                }
                className="text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5 mr-1" /> Export Payroll CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAdvanceForm({
                    staffId: payrollStaffFilter !== 'ALL' ? payrollStaffFilter : (staffList[0]?.id || ''),
                    amount: '',
                    advanceDate: new Date().toISOString().split('T')[0],
                    targetMonth: payrollMonthFilter || new Date().toISOString().slice(0, 7),
                    paymentMethod: 'CASH',
                    reason: 'Salary Advance'
                  });
                  setIsAdvanceModalOpen(true);
                }}
                className="border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Issue Salary Advance
              </Button>
              <Button
                type="button"
                onClick={() => handleOpenSalaryModal(payrollStaffFilter !== 'ALL' ? payrollStaffFilter : undefined)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Process Monthly Salary
              </Button>
            </div>
          </div>

          {/* Monthly Payroll Register Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Employee Monthly Salary Register</h3>
                <p className="text-[11px] text-slate-500">Complete month-by-month salary, bonus, advance deduction &amp; slip history</p>
              </div>
              {isPayrollLoading && <span className="text-xs text-indigo-600 font-semibold">Syncing...</span>}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[920px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-bold">Employee</th>
                    <th className="px-4 py-3 font-bold">Month</th>
                    <th className="px-4 py-3 font-bold">Base Salary</th>
                    <th className="px-4 py-3 font-bold">Bonus</th>
                    <th className="px-4 py-3 font-bold">Adv. Deducted</th>
                    <th className="px-4 py-3 font-bold">Net Payable</th>
                    <th className="px-4 py-3 font-bold">Paid / Balance</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayrollSalaries.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                        No salary records found for this filter. Click <strong>"Process Monthly Salary"</strong> to add one.
                      </td>
                    </tr>
                  ) : (
                    filteredPayrollSalaries.map((rec) => {
                      const bal = Math.max(0, Number(rec.netPayable || 0) - Number(rec.paidAmount || 0));
                      return (
                        <tr key={rec._id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{rec.staffName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {rec.referralNumber || rec.designation} • {rec.slipNumber}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-indigo-700">{rec.month}</td>
                          <td className="px-4 py-3 font-mono">PKR {Number(rec.baseSalary || 0).toLocaleString()}</td>
                          <td className="px-4 py-3 font-mono text-emerald-700">+PKR {Number(rec.bonus || 0).toLocaleString()}</td>
                          <td className="px-4 py-3 font-mono text-rose-600">
                            {Number(rec.advanceDeducted || 0) > 0 ? `-PKR ${Number(rec.advanceDeducted).toLocaleString()}` : '—'}
                          </td>
                          <td className="px-4 py-3 font-mono font-black text-slate-900">PKR {Number(rec.netPayable || 0).toLocaleString()}</td>
                          <td className="px-4 py-3 font-mono">
                            <div className="text-emerald-700 font-bold">Paid: PKR {Number(rec.paidAmount || 0).toLocaleString()}</div>
                            {bal > 0 && <div className="text-[10px] text-amber-600 font-bold">Due: PKR {bal.toLocaleString()}</div>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                              rec.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : rec.status === 'PARTIAL'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}>
                              {rec.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {bal > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayTargetSalary(rec);
                                    setPaySalaryForm({
                                      amount: bal,
                                      paymentMethod: rec.paymentMethod || 'BANK_TRANSFER',
                                      paidDate: new Date().toISOString().split('T')[0],
                                      remarks: `Salary payout for ${rec.month}`
                                    });
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] cursor-pointer"
                                >
                                  Pay
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => generateSalarySlipPdf(rec)}
                                className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer"
                                title="Download Salary Slip PDF"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setHistoryEmployee({
                                    id: String(rec.staffId),
                                    name: rec.staffName,
                                    referralNumber: rec.referralNumber,
                                    designation: rec.designation,
                                    office: rec.office
                                  })
                                }
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                title="View Complete Employee Salary & Advance History"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (window.confirm(`Delete ${rec.month} salary record for ${rec.staffName}?`)) {
                                    await apiClient.delete(`/payroll/salaries/${rec._id}`);
                                    await fetchPayrollData();
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                title="Delete Salary Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

          {/* Salary Advances Ledger Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Employee Salary Advances Ledger</h3>
                <p className="text-[11px] text-slate-500">Track mid-month advances, target deduction month &amp; unrecovered balances</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[820px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-bold">Employee</th>
                    <th className="px-4 py-3 font-bold">Advance Date</th>
                    <th className="px-4 py-3 font-bold">Target Month</th>
                    <th className="px-4 py-3 font-bold">Advance Amount</th>
                    <th className="px-4 py-3 font-bold">Remaining Balance</th>
                    <th className="px-4 py-3 font-bold">Method &amp; Reason</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayrollAdvances.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                        No salary advances recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredPayrollAdvances.map((adv) => (
                      <tr key={adv._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{adv.staffName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{adv.referralNumber}</div>
                        </td>
                        <td className="px-4 py-3 font-mono">{adv.advanceDate}</td>
                        <td className="px-4 py-3 font-mono font-bold text-indigo-700">{adv.targetMonth}</td>
                        <td className="px-4 py-3 font-mono font-bold">PKR {Number(adv.amount || 0).toLocaleString()}</td>
                        <td className="px-4 py-3 font-mono font-black text-rose-600">
                          PKR {Number(adv.remainingAmount || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-700">{adv.reason}</div>
                          <div className="text-[10px] text-slate-400">{adv.paymentMethod} • By {adv.authorizedBy}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                            adv.status === 'DEDUCTED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : adv.status === 'PARTIALLY_DEDUCTED'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {adv.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setHistoryEmployee({
                                  id: String(adv.staffId),
                                  name: adv.staffName,
                                  referralNumber: adv.referralNumber
                                })
                              }
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              title="Employee History"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (window.confirm(`Delete advance record of PKR ${adv.amount} for ${adv.staffName}?`)) {
                                  await apiClient.delete(`/payroll/advances/${adv._id}`);
                                  await fetchPayrollData();
                                }
                              }}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              title="Delete Advance"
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
        </div>
      )}

      {/* MODAL: Process Monthly Salary */}
      {isSalaryModalOpen && (
        <Modal
          isOpen={isSalaryModalOpen}
          onClose={() => setIsSalaryModalOpen(false)}
          title="Process Employee Monthly Salary"
          subtitle="Calculate base salary, bonus, and auto-deduct pending advances"
          maxWidth="lg"
        >
          <form onSubmit={handleSaveSalary} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Employee *</label>
                <select
                  required
                  value={salaryForm.staffId}
                  onChange={(e) => {
                    const sid = e.target.value;
                    const base = staffBaseSalaries[sid] || 0;
                    const adv = activeStaffAdvancesTotal(sid);
                    setSalaryForm({
                      ...salaryForm,
                      staffId: sid,
                      baseSalary: base,
                      advanceDeducted: Math.min(base, adv)
                    });
                  }}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="">-- Choose Employee --</option>
                  {staffList.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.referralNumber || s.designation})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Salary Month *</label>
                <input
                  type="month"
                  required
                  value={salaryForm.month}
                  onChange={(e) => setSalaryForm({ ...salaryForm, month: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>

            {salaryForm.staffId && activeStaffAdvancesTotal(salaryForm.staffId) > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-amber-900">
                <span>
                  Unrecovered Salary Advance Balance: <strong>PKR {activeStaffAdvancesTotal(salaryForm.staffId).toLocaleString()}</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSalaryForm({
                      ...salaryForm,
                      advanceDeducted: activeStaffAdvancesTotal(salaryForm.staffId)
                    })
                  }
                  className="px-2.5 py-1 bg-amber-200 hover:bg-amber-300 rounded-lg font-bold text-[11px] cursor-pointer"
                >
                  Deduct Full Advance
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Base Salary (PKR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={salaryForm.baseSalary}
                  onChange={(e) => setSalaryForm({ ...salaryForm, baseSalary: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bonus / Comm. (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={salaryForm.bonus}
                  onChange={(e) => setSalaryForm({ ...salaryForm, bonus: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Advance Deducted</label>
                <input
                  type="number"
                  min={0}
                  value={salaryForm.advanceDeducted}
                  onChange={(e) => setSalaryForm({ ...salaryForm, advanceDeducted: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl text-rose-700 font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Other Deductions</label>
                <input
                  type="number"
                  min={0}
                  value={salaryForm.otherDeductions}
                  onChange={(e) => setSalaryForm({ ...salaryForm, otherDeductions: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>

            {(() => {
              const net = Math.max(
                0,
                Number(salaryForm.baseSalary || 0) +
                  Number(salaryForm.bonus || 0) -
                  Number(salaryForm.advanceDeducted || 0) -
                  Number(salaryForm.otherDeductions || 0)
              );
              return (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between">
                  <span className="font-bold text-indigo-900">Net Payable Salary:</span>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-black text-indigo-700 font-mono">PKR {net.toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => setSalaryForm({ ...salaryForm, paidAmount: net })}
                      className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                    >
                      Mark Full Paid
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Paid Now (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={salaryForm.paidAmount}
                  onChange={(e) => setSalaryForm({ ...salaryForm, paidAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={salaryForm.paymentMethod}
                  onChange={(e) => setSalaryForm({ ...salaryForm, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CASH">Cash in Hand</option>
                  <option value="ONLINE">JazzCash / EasyPaisa</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={salaryForm.paidDate}
                  onChange={(e) => setSalaryForm({ ...salaryForm, paidDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Remarks / Notes</label>
              <input
                type="text"
                value={salaryForm.remarks}
                onChange={(e) => setSalaryForm({ ...salaryForm, remarks: e.target.value })}
                placeholder="e.g. December salary cleared via Meezan Bank"
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setIsSalaryModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">Save Salary Record</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: Issue Salary Advance */}
      {isAdvanceModalOpen && (
        <Modal
          isOpen={isAdvanceModalOpen}
          onClose={() => setIsAdvanceModalOpen(false)}
          title="Issue Employee Salary Advance"
          subtitle="Record advance payment to be deducted from upcoming monthly salary"
          maxWidth="md"
        >
          <form onSubmit={handleSaveAdvance} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Employee *</label>
              <select
                required
                value={advanceForm.staffId}
                onChange={(e) => setAdvanceForm({ ...advanceForm, staffId: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl bg-white"
              >
                <option value="">-- Choose Employee --</option>
                {staffList.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.referralNumber || s.designation})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Advance Amount (PKR) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={advanceForm.amount}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, amount: e.target.value })}
                  placeholder="e.g. 15000"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Deduction Month *</label>
                <input
                  type="month"
                  required
                  value={advanceForm.targetMonth}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, targetMonth: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Advance Date *</label>
                <input
                  type="date"
                  required
                  value={advanceForm.advanceDate}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, advanceDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={advanceForm.paymentMethod}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="CASH">Cash in Hand</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="ONLINE">JazzCash / EasyPaisa</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason / Notes</label>
              <input
                type="text"
                value={advanceForm.reason}
                onChange={(e) => setAdvanceForm({ ...advanceForm, reason: e.target.value })}
                placeholder="e.g. Medical / Family emergency advance"
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setIsAdvanceModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white">Issue Advance</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: Pay Remaining Salary */}
      {payTargetSalary && (
        <Modal
          isOpen={!!payTargetSalary}
          onClose={() => setPayTargetSalary(null)}
          title={`Pay Salary: ${payTargetSalary.staffName}`}
          subtitle={`Month: ${payTargetSalary.month} • Slip: ${payTargetSalary.slipNumber}`}
          maxWidth="md"
        >
          <form onSubmit={handlePaySalarySubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount to Pay (PKR) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={paySalaryForm.amount}
                  onChange={(e) => setPaySalaryForm({ ...paySalaryForm, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paySalaryForm.paymentMethod}
                  onChange={(e) => setPaySalaryForm({ ...paySalaryForm, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CASH">Cash in Hand</option>
                  <option value="ONLINE">JazzCash / EasyPaisa</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Paid Date</label>
                <input
                  type="date"
                  value={paySalaryForm.paidDate}
                  onChange={(e) => setPaySalaryForm({ ...paySalaryForm, paidDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={paySalaryForm.remarks}
                  onChange={(e) => setPaySalaryForm({ ...paySalaryForm, remarks: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setPayTargetSalary(null)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">Confirm Payment</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: Complete Employee Salary & Advance History */}
      {historyEmployee && (
        <Modal
          isOpen={!!historyEmployee}
          onClose={() => setHistoryEmployee(null)}
          title={`Complete Payroll History: ${historyEmployee.name}`}
          subtitle={`${historyEmployee.designation || 'Staff'} • Ref: ${historyEmployee.referralNumber || 'N/A'}`}
          maxWidth="4xl"
        >
          {(() => {
            const empSalaries = payrollSalaries.filter(s => String(s.staffId) === historyEmployee.id);
            const empAdvances = payrollAdvances.filter(a => String(a.staffId) === historyEmployee.id);
            const lifetimePaid = empSalaries.reduce((sum, s) => sum + Number(s.paidAmount || 0), 0);
            const lifetimeAdvances = empAdvances.reduce((sum, a) => sum + Number(a.amount || 0), 0);
            const unrecoveredAdv = empAdvances.reduce((sum, a) => sum + Number(a.remainingAmount || 0), 0);

            return (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <div className="text-[10px] font-bold text-emerald-700 uppercase">Lifetime Salary Paid</div>
                    <div className="text-base font-black text-emerald-900 font-mono">PKR {lifetimePaid.toLocaleString()}</div>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <div className="text-[10px] font-bold text-amber-700 uppercase">Total Advances Taken</div>
                    <div className="text-base font-black text-amber-900 font-mono">PKR {lifetimeAdvances.toLocaleString()}</div>
                  </div>
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                    <div className="text-[10px] font-bold text-rose-700 uppercase">Pending Advance Balance</div>
                    <div className="text-base font-black text-rose-900 font-mono">PKR {unrecoveredAdv.toLocaleString()}</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2">Monthly Salary History ({empSalaries.length})</h4>
                  <div className="border rounded-xl overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b text-slate-600">
                        <tr>
                          <th className="px-3 py-2">Month</th>
                          <th className="px-3 py-2">Base</th>
                          <th className="px-3 py-2">Bonus</th>
                          <th className="px-3 py-2">Adv. Deducted</th>
                          <th className="px-3 py-2">Net Payable</th>
                          <th className="px-3 py-2">Paid</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-right">Slip</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {empSalaries.length === 0 ? (
                          <tr><td colSpan={8} className="px-3 py-4 text-center text-slate-400">No salary history</td></tr>
                        ) : empSalaries.map(s => (
                          <tr key={s._id}>
                            <td className="px-3 py-2 font-mono font-bold">{s.month}</td>
                            <td className="px-3 py-2 font-mono">PKR {Number(s.baseSalary).toLocaleString()}</td>
                            <td className="px-3 py-2 font-mono text-emerald-700">+{Number(s.bonus || 0).toLocaleString()}</td>
                            <td className="px-3 py-2 font-mono text-rose-600">-{Number(s.advanceDeducted || 0).toLocaleString()}</td>
                            <td className="px-3 py-2 font-mono font-bold">PKR {Number(s.netPayable).toLocaleString()}</td>
                            <td className="px-3 py-2 font-mono text-emerald-700">PKR {Number(s.paidAmount).toLocaleString()}</td>
                            <td className="px-3 py-2 font-bold">{s.status}</td>
                            <td className="px-3 py-2 text-right">
                              <button type="button" onClick={() => generateSalarySlipPdf(s)} className="text-indigo-600 font-bold hover:underline cursor-pointer">
                                PDF Slip
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2">Salary Advances History ({empAdvances.length})</h4>
                  <div className="border rounded-xl overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b text-slate-600">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Target Month</th>
                          <th className="px-3 py-2">Amount</th>
                          <th className="px-3 py-2">Remaining</th>
                          <th className="px-3 py-2">Reason</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {empAdvances.length === 0 ? (
                          <tr><td colSpan={6} className="px-3 py-4 text-center text-slate-400">No advances taken</td></tr>
                        ) : empAdvances.map(a => (
                          <tr key={a._id}>
                            <td className="px-3 py-2 font-mono">{a.advanceDate}</td>
                            <td className="px-3 py-2 font-mono font-bold">{a.targetMonth}</td>
                            <td className="px-3 py-2 font-mono font-bold">PKR {Number(a.amount).toLocaleString()}</td>
                            <td className="px-3 py-2 font-mono text-rose-600">PKR {Number(a.remainingAmount).toLocaleString()}</td>
                            <td className="px-3 py-2">{a.reason}</td>
                            <td className="px-3 py-2 font-bold">{a.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}
    </div>
  );
};
