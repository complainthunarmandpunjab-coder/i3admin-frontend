import React, { useState, useMemo } from 'react';
import { useAppStore } from '../../store/useStore';
import { Modal } from '../../components/ui/Modal';
import {
  Users,
  FileText,
  CheckCircle,
  XCircle,
  BarChart3,
  ChevronDown,
  Calendar,
  ArrowRight,
  MoreVertical,
  Building2,
  CheckSquare,
  Square,
  Clock,
  Award
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { useNavigate } from 'react-router-dom';

export const StaffDashboard: React.FC = () => {
  const { currentUser, role, students, applications, addStudent, leads, staffList } = useAppStore();
  const navigate = useNavigate();

  const isAgent = role === 'agent' || currentUser?.role?.toLowerCase() === 'agent' || (currentUser as any)?.designation?.toLowerCase().includes('agent');
  
  // Resolve matching staff profile from team directory
  const matchedStaff = useMemo(() => {
    return staffList.find(s =>
      (currentUser?.email && s.email?.toLowerCase() === currentUser.email?.toLowerCase()) ||
      (currentUser?.id && (s.id === currentUser.id || (s as any).userId === currentUser.id)) ||
      (currentUser?.name && s.name?.toLowerCase() === currentUser.name?.toLowerCase())
    );
  }, [staffList, currentUser]);

  const resolvedReferral = currentUser?.referralNumber || matchedStaff?.referralNumber || (currentUser as any)?.referralCode || '';
  const resolvedStaffId = matchedStaff?.id || currentUser?.id || '';
  const resolvedStaffName = currentUser?.name || matchedStaff?.name || '';

  const staffUser = (matchedStaff || currentUser) as any;
  const staffReferral = resolvedReferral;

  // Filter clients belonging specifically to this consultant/agent
  const myClients = useMemo(() => {
    const normalizedRef = resolvedReferral?.toUpperCase();
    return students.filter(s => {
      const sAssignedId = (s as any).assignedStaffId?._id || s.assignedStaffId;
      return (
        (normalizedRef && s.referralNumber?.toUpperCase() === normalizedRef) ||
        (resolvedStaffId && sAssignedId === resolvedStaffId) ||
        (currentUser?.id && sAssignedId === currentUser.id) ||
        (isAgent && (s.referralNumber?.toUpperCase().startsWith('I3AGT') || !sAssignedId))
      );
    });
  }, [students, resolvedReferral, resolvedStaffId, currentUser, isAgent]);

  // Filter applications belonging specifically to this consultant/agent
  const myApplications = useMemo(() => {
    return applications.filter(a =>
      (resolvedReferral && a.referralNumber === resolvedReferral) ||
      (resolvedStaffId && a.staffId === resolvedStaffId) ||
      (currentUser?.id && a.staffId === currentUser.id) ||
      (resolvedStaffName && a.staffName?.toLowerCase() === resolvedStaffName.toLowerCase()) ||
      (isAgent && (a.referralNumber?.startsWith('I3AGT') || a.referralNumber === 'I3AGT00001' || a.referralNumber === 'I3AGT00002'))
    );
  }, [applications, resolvedReferral, resolvedStaffId, currentUser, resolvedStaffName, isAgent]);

  const myLeads = useMemo(() => {
    return leads.filter(l =>
      (resolvedStaffId && l.assignedStaffId === resolvedStaffId) ||
      (currentUser?.id && l.assignedStaffId === currentUser.id) ||
      (resolvedReferral && (l as any).referralNumber === resolvedReferral)
    );
  }, [leads, resolvedStaffId, currentUser, resolvedReferral]);

  // Modal state for adding a client
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [overviewFilter, setOverviewFilter] = useState<'30days' | '7days' | '90days'>('30days');

  // Interactive task list
  const [tasks, setTasks] = useState([
    { id: '1', title: isAgent ? 'Partner Desk Active & Verified' : 'Follow up — Hassan Ali', time: isAgent ? 'Active' : '10:30 AM', completed: isAgent, highlight: true },
    { id: '2', title: isAgent ? 'Awaiting New Student Referrals' : 'Document collection — Maria', time: isAgent ? 'Queue Empty' : '01:00 PM', completed: false, highlight: false },
    { id: '3', title: isAgent ? 'Review University Commission Guide' : 'Application update — Ahmed', time: isAgent ? '12:00 PM' : '03:30 PM', completed: false, highlight: false },
    { id: '4', title: isAgent ? 'Connect with Admissions Desk' : 'University shortlisting — Sara', time: isAgent ? '02:00 PM' : '04:30 PM', completed: false, highlight: false }
  ]);

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  // Form state
  const [newClientData, setNewClientData] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'United Kingdom',
    preferredUniversity: 'University of Manchester',
    visaType: 'Tier 4 General Student'
  });

  const totalLeadsCount = myLeads.length;
  const totalClientsCount = myClients.length;
  const totalAppsCount = myApplications.length;
  const approvedAppsCount = myApplications.filter(a => ['Unconditional Offer', 'Visa Approved', 'Completed', 'Approved', 'approved'].includes(a.status)).length;
  const rejectedAppsCount = myApplications.filter(a => ['Visa Rejected', 'Withdrawn', 'Rejected', 'rejected'].includes(a.status)).length;
  const inProgressAppsCount = Math.max(0, totalAppsCount - approvedAppsCount - rejectedAppsCount);

  // Application progress donut data
  const donutProgressData = useMemo(() => {
    if (totalAppsCount === 0) {
      return [{ name: 'No Applications', value: 1, color: '#E2E8F0' }];
    }
    return [
      { name: 'In Progress', value: inProgressAppsCount, color: '#8B5CF6' },
      { name: 'Approved', value: approvedAppsCount, color: '#10B981' },
      { name: 'Rejected', value: rejectedAppsCount, color: '#EF4444' }
    ];
  }, [totalAppsCount, inProgressAppsCount, approvedAppsCount, rejectedAppsCount]);

  // Lead activity bar chart data
  const leadActivityData = useMemo(() => {
    if (totalLeadsCount === 0) {
      return [
        { date: 'Oct 05', count: 0 },
        { date: 'Oct 10', count: 0 },
        { date: 'Oct 15', count: 0 },
        { date: 'Oct 20', count: 0 },
        { date: 'Oct 25', count: 0 },
        { date: 'Oct 30', count: 0 }
      ];
    }
    return [
      { date: 'Oct 05', count: 0 },
      { date: 'Oct 10', count: 0 },
      { date: 'Oct 15', count: 0 },
      { date: 'Oct 20', count: 0 },
      { date: 'Oct 25', count: 0 },
      { date: 'Oct 30', count: totalLeadsCount }
    ];
  }, [totalLeadsCount]);

  // Real recent leads for this user
  const displayLeads = useMemo(() => {
    return myLeads.slice(0, 4).map((l, i) => ({
      id: l.id || `lead-${i}`,
      name: (l as any).fullName || l.name || 'Lead Student',
      avatar: `https://images.unsplash.com/photo-${1534528741775 + i * 200}?auto=format&fit=crop&q=80&w=100`,
      interest: l.country ? `${l.country} — ${l.qualification || 'Masters'}` : 'UK — Masters',
      status: l.status || 'New',
      created: l.createdDate || 'Today'
    }));
  }, [myLeads]);

  // Real active students for this user
  const displayStudents = useMemo(() => {
    return myClients.slice(0, 6).map((s, i) => {
      const studentApp = applications.find(a =>
        a.studentId === s.id ||
        (a as any)._id === s.id ||
        a.studentName?.toLowerCase() === s.name.toLowerCase()
      );
      return {
        id: s.id || `client-${i}`,
        name: s.name,
        avatar: `https://images.unsplash.com/photo-${1494790108377 + i * 150}?auto=format&fit=crop&q=80&w=100`,
        university: studentApp?.universityName || s.preferredUniversity || 'University Admissions',
        stage: studentApp?.status || s.applicationStatus || 'Submitted',
        applicationId: studentApp?.id || ''
      };
    });
  }, [myClients, applications]);

  const handleAddClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addStudent({
      name: newClientData.name,
      email: newClientData.email,
      phone: newClientData.phone,
      country: newClientData.country,
      preferredUniversity: newClientData.preferredUniversity,
      visaType: newClientData.visaType,
      referralNumber: staffReferral,
      assignedStaffId: staffUser?.id || ''
    });
    setIsAddClientOpen(false);
    setNewClientData({
      name: '',
      email: '',
      phone: '',
      country: 'United Kingdom',
      preferredUniversity: 'University of Manchester',
      visaType: 'Tier 4 General Student'
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. HERO BANNER: Gothic University with Fluid Wave Gradient & Consultant Dashboard Badge */}
      <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200/80 min-h-[190px] sm:min-h-[220px] flex items-center bg-[#0B0F26]">
        {/* Background Image placed right */}
        <img
          src="/Students Facing Gothic University Building.png"
          alt="Gothic Campus"
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none"
        />

        {/* Fluid wave dark gradient overlay on left for high contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C0F28] via-[#10143E]/95 via-45% to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-radial-[at_top_left] from-indigo-900/40 via-transparent to-transparent pointer-events-none" />

        {/* Banner Content */}
        <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-center max-w-2xl">
          {/* Glass Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-[11px] font-semibold w-fit mb-3">
            <BarChart3 className="w-3.5 h-3.5 text-indigo-300" />
            <span>{isAgent ? 'Education Agent Portal' : 'Consultant Dashboard'}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
            Welcome back, {staffUser?.name || (isAgent ? 'Education Partner' : 'Ali Raza')}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300/95 mt-1.5 leading-relaxed font-normal">
            {isAgent
              ? 'Track your student referrals, monitor application status, and maximize your student enrollments.'
              : 'Track your leads, manage students and applications, and achieve your admission targets.'}
          </p>
        </div>
      </div>

      {/* 2. TOP 5 METRIC CARDS (Consultant / Agent Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: My Leads / My Referrals (Purple) */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shadow-2xs">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                {isAgent ? 'My Referrals' : 'My Leads'}
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {totalLeadsCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            {totalLeadsCount > 0 ? (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                ↑ +{totalLeadsCount} <span className="text-slate-400 font-normal">active</span>
              </span>
            ) : (
              <span className="text-slate-400 font-medium flex items-center gap-1">
                — <span className="text-slate-400 font-normal">No leads assigned</span>
              </span>
            )}
            <svg className="w-16 h-6 text-purple-500" viewBox="0 0 100 30" fill="none">
              {totalLeadsCount > 0 ? (
                <path d="M0 22 Q 25 8, 50 20 T 100 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              ) : (
                <line x1="0" y1="15" x2="100" y2="15" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
              )}
            </svg>
          </div>
        </div>

        {/* Card 2: My Students (Blue) */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shadow-2xs">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                My Students
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {totalClientsCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            {totalClientsCount > 0 ? (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                ↑ +{totalClientsCount} <span className="text-slate-400 font-normal">enrolled</span>
              </span>
            ) : (
              <span className="text-slate-400 font-medium flex items-center gap-1">
                — <span className="text-slate-400 font-normal">No students yet</span>
              </span>
            )}
            <svg className="w-16 h-6 text-blue-500" viewBox="0 0 100 30" fill="none">
              {totalClientsCount > 0 ? (
                <path d="M0 25 Q 30 10, 60 22 T 100 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              ) : (
                <line x1="0" y1="15" x2="100" y2="15" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
              )}
            </svg>
          </div>
        </div>

        {/* Card 3: My Applications (Green) */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                My Applications
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {totalAppsCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            {totalAppsCount > 0 ? (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                ↑ +{totalAppsCount} <span className="text-slate-400 font-normal">active</span>
              </span>
            ) : (
              <span className="text-slate-400 font-medium flex items-center gap-1">
                — <span className="text-slate-400 font-normal">No applications</span>
              </span>
            )}
            <svg className="w-16 h-6 text-emerald-500" viewBox="0 0 100 30" fill="none">
              {totalAppsCount > 0 ? (
                <path d="M0 15 Q 25 24, 50 15 T 100 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              ) : (
                <line x1="0" y1="15" x2="100" y2="15" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
              )}
            </svg>
          </div>
        </div>

        {/* Card 4: Approved / Offers Issued (Amber / Gold) */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shadow-2xs">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                {isAgent ? 'Offers Issued' : 'Approved'}
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {approvedAppsCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            {approvedAppsCount > 0 ? (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                ↑ +{approvedAppsCount} <span className="text-slate-400 font-normal">offers</span>
              </span>
            ) : (
              <span className="text-slate-400 font-medium flex items-center gap-1">
                — <span className="text-slate-400 font-normal">No offers yet</span>
              </span>
            )}
            <svg className="w-16 h-6 text-amber-500" viewBox="0 0 100 30" fill="none">
              {approvedAppsCount > 0 ? (
                <path d="M0 22 Q 35 6, 70 20 T 100 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              ) : (
                <line x1="0" y1="15" x2="100" y2="15" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
              )}
            </svg>
          </div>
        </div>

        {/* Card 5: Partner Rating / Rejected */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className={`w-10 h-10 rounded-xl ${isAgent ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-rose-50 text-rose-600 border border-rose-100'} flex items-center justify-center shadow-2xs`}>
              {isAgent ? <Award className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                {isAgent ? 'Partner Rating' : 'Rejected'}
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {isAgent ? `${(staffUser as any)?.rating !== undefined ? (staffUser as any).rating : 5}.0 ⭐` : rejectedAppsCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            {isAgent ? (
              <span className="text-amber-600 font-semibold flex items-center gap-1">
                ★ {totalLeadsCount > 0 ? 'Top Rated Partner' : 'Registered Partner'}
              </span>
            ) : (
              <span className="text-slate-500 font-medium flex items-center gap-1">
                — <span className="text-slate-400 font-normal">No change</span>
              </span>
            )}
            <svg className={`w-16 h-6 ${isAgent ? 'text-amber-500' : 'text-rose-500'}`} viewBox="0 0 100 30" fill="none">
              <line x1="0" y1="15" x2="100" y2="15" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
            </svg>
          </div>
        </div>
      </div>

      {/* 3. MIDDLE ROW: Activity, Application Progress, Today's Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Col 1: Lead / Referral Activity Bar Chart (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                {isAgent ? 'Referral & Application Activity' : 'My Lead Activity'}
              </h3>
            </div>
            <div className="relative">
              <select
                value={overviewFilter}
                onChange={(e: any) => setOverviewFilter(e.target.value)}
                className="text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 pr-6 appearance-none focus:outline-none cursor-pointer"
              >
                <option value="30days">Last 30 Days</option>
                <option value="7days">Last 7 Days</option>
                <option value="90days">Last 90 Days</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="h-52 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadActivityData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    color: '#fff',
                    borderRadius: '8px',
                    fontSize: '11px',
                    border: 'none'
                  }}
                />
                <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Col 2: Application Progress Donut Chart (4 cols) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Application Progress</h3>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 h-auto min-h-[13rem]">
            <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutProgressData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={66}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {donutProgressData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              {/* Centered Total Count */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-black text-slate-900 leading-none">{totalAppsCount}</span>
                <span className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Applications</span>
              </div>
            </div>

            {/* Right Legend with % */}
            <div className="w-full sm:w-auto space-y-2 sm:space-y-2.5 text-xs">
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" /> In Progress ({inProgressAppsCount})
                </span>
                <span className="font-bold text-slate-900 sm:ml-auto">
                  {totalAppsCount > 0 ? `${Math.round((inProgressAppsCount / totalAppsCount) * 100)}%` : '0%'}
                </span>
              </div>
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" /> Approved ({approvedAppsCount})
                </span>
                <span className="font-bold text-slate-900 sm:ml-auto">
                  {totalAppsCount > 0 ? `${Math.round((approvedAppsCount / totalAppsCount) * 100)}%` : '0%'}
                </span>
              </div>
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" /> Rejected ({rejectedAppsCount})
                </span>
                <span className="font-bold text-slate-900 sm:ml-auto">
                  {totalAppsCount > 0 ? `${Math.round((rejectedAppsCount / totalAppsCount) * 100)}%` : '0%'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Col 3: Today's Tasks Checklist (3 cols) */}
        <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Today's Tasks</h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('/staff/leads')}
              className="text-xs text-indigo-600 font-semibold hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {tasks.map(task => (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                  task.completed
                    ? 'bg-slate-50/60 border-slate-100 text-slate-400'
                    : 'bg-white border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/30 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {task.completed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 hover:text-indigo-600 shrink-0" />
                  )}
                  <span className={`text-xs font-semibold truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    {task.title}
                  </span>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 flex items-center gap-1 ${
                  task.highlight
                    ? 'bg-purple-50 text-purple-700 border border-purple-100'
                    : 'text-slate-400 bg-slate-50'
                }`}>
                  <Clock className="w-3 h-3" />
                  {task.time}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. BOTTOM ROW: Recent Leads, My Students (Active), Explore Partner Universities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Col 1: Recent Leads / Referrals Table (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">{isAgent ? 'Recent Referrals' : 'Recent Leads'}</h3>
            <button
              type="button"
              onClick={() => navigate(isAgent ? '/staff/clients' : '/staff/leads')}
              className="text-xs text-indigo-600 font-semibold hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {displayLeads.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center justify-center flex-1">
              <div className="w-12 h-12 rounded-2xl bg-purple-50/60 border border-purple-100 flex items-center justify-center text-purple-500 mb-2.5 shadow-2xs">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-800">No leads or referrals assigned yet</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[260px] text-center leading-relaxed">
                {isAgent
                  ? 'Your partner desk has 0 active leads. New student referrals will show here once assigned.'
                  : 'You currently have 0 assigned leads. New form submissions will appear here.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">
                  <tr>
                    <th className="pb-2.5 font-semibold">Name</th>
                    <th className="pb-2.5 font-semibold">Interest</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                    <th className="pb-2.5 font-semibold text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <img
                            src={lead.avatar}
                            alt={lead.name}
                            className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200"
                          />
                          <span className="font-semibold text-slate-900 truncate max-w-[120px]">{lead.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-slate-600 truncate max-w-[140px] font-medium">{lead.interest}</td>
                      <td className="py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          lead.status === 'New'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200/80'
                            : (lead.status as string) === 'In Discussion' || lead.status === 'Interested' || lead.status === 'Contacted'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                            : 'bg-purple-50 text-purple-700 border border-purple-200/80'
                        }`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-slate-500 font-medium text-[11px]">
                        {lead.created}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Col 2: My Students (Active) (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">My Students (Active)</h3>
            <button
              type="button"
              onClick={() => navigate('/staff/clients')}
              className="text-xs text-indigo-600 font-semibold hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {displayStudents.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center justify-center flex-1">
              <div className="w-12 h-12 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center justify-center text-blue-500 mb-2.5 shadow-2xs">
                <Building2 className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-800">No active students</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[260px] text-center leading-relaxed">
                {isAgent
                  ? 'No students enrolled under your partner code yet. Use Quick Actions to register a student.'
                  : 'You do not have any enrolled students in progress.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {displayStudents.map((st) => (
                <div key={st.id} className="p-2.5 rounded-xl border border-slate-100 hover:border-indigo-100 bg-slate-50/50 hover:bg-indigo-50/30 transition-all flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={st.avatar}
                      alt={st.name}
                      className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{st.name}</h4>
                      <p className="text-[11px] text-slate-500 truncate">{st.university}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      (st.stage as string) === 'Application' || (st.stage as string) === 'Submitted'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : (st.stage as string) === 'Documents' || (st.stage as string) === 'Under Review'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-purple-50 text-purple-700 border border-purple-200'
                    }`}>
                      {st.stage}
                    </span>
                    <button className="text-slate-400 hover:text-slate-700 p-1 rounded">
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Col 3: Explore Our Partner Universities (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl overflow-hidden shadow-md relative min-h-[220px] flex flex-col justify-end p-5 text-white group">
          {/* Background image */}
          <img
            src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=800"
            alt="Explore Universities"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 pointer-events-none"
          />
          {/* Dark blue gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C152E] via-[#0C152E]/80 to-indigo-950/40 pointer-events-none" />

          {/* Card Content */}
          <div className="relative z-10 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white mb-1 shadow-sm">
              <Building2 className="w-4 h-4" />
            </div>
            <h4 className="text-base font-extrabold text-white tracking-tight leading-snug">
              Explore Our<br />Partner Universities
            </h4>
            <p className="text-xs text-slate-200/90 leading-relaxed font-normal">
              Access 48+ leading global universities for your students.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/staff/universities')}
                className="w-full py-2 px-3.5 bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95"
              >
                <span>Browse Universities</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: My Student Applications & Live Stages */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {isAgent ? 'My Partner Student Applications & Live Stages' : 'My Student Applications & Live Stages'}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200">
                {myApplications.length} {myApplications.length === 1 ? 'Application' : 'Applications'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Live tracking of applications lodged with universities & embassy visa stages
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/staff/clients')}
            className="text-xs text-indigo-600 font-semibold hover:text-indigo-800 flex items-center gap-1 self-start sm:self-center cursor-pointer"
          >
            Manage Clients & Apps <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {myApplications.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-center text-indigo-500 mb-2.5">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-slate-800">No applications lodged yet</p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-sm text-center leading-relaxed">
              {isAgent
                ? 'Applications submitted for your students will display here with live status updates from the Processor Desk.'
                : 'Process an application for one of your enrolled students to start real-time tracking.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">
                <tr>
                  <th className="pb-2.5 font-semibold">App ID</th>
                  <th className="pb-2.5 font-semibold">Student Client</th>
                  <th className="pb-2.5 font-semibold">University & Country</th>
                  <th className="pb-2.5 font-semibold">Program</th>
                  <th className="pb-2.5 font-semibold">Intake</th>
                  <th className="pb-2.5 font-semibold">Live Stage / Status</th>
                  <th className="pb-2.5 font-semibold text-right">Referral / Agent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myApplications.map((app) => {
                  const rawStatus = (app.status || 'Submitted').replace(/_/g, ' ');
                  const isApproved = rawStatus.toLowerCase().includes('approved') || rawStatus.toLowerCase().includes('unconditional');
                  const isUnderReview = rawStatus.toLowerCase().includes('review') || rawStatus.toLowerCase().includes('conditional');
                  const isRejected = rawStatus.toLowerCase().includes('reject') || rawStatus.toLowerCase().includes('withdrawn');
                  const isVisa = rawStatus.toLowerCase().includes('visa') || rawStatus.toLowerCase().includes('cas');

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 font-mono font-bold text-indigo-600">
                        {app.id}
                      </td>
                      <td className="py-3">
                        <div className="font-semibold text-slate-900">{app.studentName}</div>
                      </td>
                      <td className="py-3">
                        <div className="font-medium text-slate-800">{app.universityName}</div>
                        <div className="text-[10px] text-slate-400">{app.country}</div>
                      </td>
                      <td className="py-3 text-slate-600 font-medium">
                        {app.programName}
                      </td>
                      <td className="py-3 text-slate-500 font-medium text-[11px]">
                        {app.intake || '2026/2027'}
                      </td>
                      <td className="py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          isApproved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isUnderReview
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : isVisa
                            ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                            : isRejected
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            isApproved ? 'bg-emerald-500' : isUnderReview ? 'bg-amber-500' : isVisa ? 'bg-cyan-500' : isRejected ? 'bg-rose-500' : 'bg-blue-500 animate-pulse'
                          }`} />
                          {rawStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <span className="font-mono text-[11px] text-slate-500 font-semibold bg-slate-100 px-2 py-0.5 rounded">
                          {app.referralNumber || resolvedReferral || 'DIRECT'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal for adding client */}
      <Modal
        isOpen={isAddClientOpen}
        onClose={() => setIsAddClientOpen(false)}
        title="Add New Student Profile"
      >
        <form onSubmit={handleAddClientSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Student Full Name *</label>
            <input
              type="text"
              value={newClientData.name}
              onChange={e => setNewClientData({ ...newClientData, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                value={newClientData.email}
                onChange={e => setNewClientData({ ...newClientData, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
              <input
                type="text"
                value={newClientData.phone}
                onChange={e => setNewClientData({ ...newClientData, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Preferred Destination Country</label>
            <select
              value={newClientData.country}
              onChange={e => setNewClientData({ ...newClientData, country: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="United Kingdom">United Kingdom</option>
              <option value="United States">United States</option>
              <option value="Canada">Canada</option>
              <option value="Australia">Australia</option>
              <option value="Germany">Germany</option>
              <option value="France">France</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddClientOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
            >
              Save Student
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StaffDashboard;
