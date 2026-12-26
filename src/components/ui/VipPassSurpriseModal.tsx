import React, { useMemo } from 'react';
import {
  Plane,
  Flame,
  PhoneCall,
  Sparkles,
  CheckCircle2,
  X,
  ArrowRight,
  Award,
  Globe,
  MapPin,
  ShieldCheck,
  Target,
  Users,
  Mail,
  Phone,
  Building2,
  Calendar,
  Briefcase
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useStore';
import { KernLanyardPass } from './KernLanyardPass';
import type { Lead, Staff } from '../../types';

interface VipPassSurpriseModalProps {
  mode: 'briefing' | 'lanyard' | null;
  onClose: () => void;
}

// Exact same helper used in StaffLeads.tsx so counts & assigned sheets match 100% with real database
function getLeadSheetName(lead: Lead): string {
  if (lead.sheetName && lead.sheetName.trim()) {
    const s = lead.sheetName.trim().toLowerCase();
    if (s.includes('hungary')) return 'Hungary';
    if (s.includes('france')) return 'France';
    if (s.includes('germany')) return 'Germany';
    if (s.includes('italy')) return 'Italy';
    if (s.includes('uk')) return 'UK';
    if (s.includes('usa')) return 'USA';
    return lead.sheetName.trim();
  }
  if (lead.country && lead.country.trim()) {
    return lead.country.trim();
  }
  const combined = `${lead.campaignName || ''} ${lead.formName || ''} ${lead.interestedProgram || ''}`.toLowerCase();
  if (combined.includes('hungary')) return 'Hungary';
  if (combined.includes('france')) return 'France';
  if (combined.includes('germany')) return 'Germany';
  if (combined.includes('italy')) return 'Italy';
  if (combined.includes('uk')) return 'UK';
  if (combined.includes('usa')) return 'USA';
  return 'General';
}

export const VipPassSurpriseModal: React.FC<VipPassSurpriseModalProps> = ({ mode, onClose }) => {
  const { currentUser, role, leads, sheetAssignments, students } = useAppStore();
  const navigate = useNavigate();

  const staffUser = role === 'staff' ? (currentUser as Staff) : null;
  const staffId = staffUser?.id || currentUser?.id;
  const staffReferral =
    (currentUser as any)?.referralNumber ||
    staffUser?.referralNumber ||
    (role === 'admin' ? 'I3-ADMIN-HQ' : 'I3-VIP-001');

  const userName = currentUser?.name || (role === 'admin' ? 'Global Admin' : 'Consultant');
  const userEmail = currentUser?.email || 'consultant@i3global.com';
  const userPhone =
    (currentUser as any)?.phone ||
    staffUser?.phone ||
    '+92 300 0000000';

  const designation =
    (currentUser as any)?.designation ||
    staffUser?.designation ||
    (role === 'admin'
      ? 'Executive HQ Administrator'
      : role === 'processor'
      ? 'Application Processor'
      : role === 'agent'
      ? 'Education Agent'
      : 'Education Consultant');

  const officeLocation = `${(currentUser as any)?.office || staffUser?.office || 'Lahore HQ'} • ${(currentUser as any)?.city || staffUser?.city || 'Lahore'}`;

  const department =
    role === 'admin'
      ? 'Executive Operations & HQ'
      : role === 'processor'
      ? 'Visa & Processing Desk'
      : role === 'agent'
      ? 'Agent Network & Outreach'
      : 'Admissions & Consultancy';

  // Compute exact real stats for this consultant / admin (used in daily mission briefing)
  const stats = useMemo(() => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const safeStudents = Array.isArray(students) ? students : [];

    const myAssignedSheetNames = (sheetAssignments || [])
      .filter((sa: any) => {
        const saStaffId = sa.assignedStaffId?._id || sa.assignedStaffId;
        return saStaffId === staffId || sa.assignedReferralNumber === staffReferral;
      })
      .map((sa: any) => String(sa.sheetName).toLowerCase());

    const isMyLead = (lead: Lead) => {
      if (role === 'admin') return true;
      if (
        lead.assignedStaffId &&
        (lead.assignedStaffId === staffId || (lead.assignedStaffId as any)?._id === staffId)
      ) {
        return true;
      }
      const dest = getLeadSheetName(lead).toLowerCase();
      const rawSheet = (lead.sheetName || '').toLowerCase();
      const rawCountry = (lead.country || '').toLowerCase();
      return myAssignedSheetNames.some(assigned => {
        if (!assigned) return false;
        return (
          dest === assigned ||
          dest.includes(assigned) ||
          assigned.includes(dest) ||
          rawSheet.includes(assigned) ||
          rawCountry.includes(assigned)
        );
      });
    };

    const myLeads = safeLeads.filter(isMyLead);
    const myStudents =
      role === 'admin'
        ? safeStudents
        : safeStudents.filter(
            s => s.referralNumber === staffReferral || s.assignedStaffId === staffId
          );

    const newLeadsCount = myLeads.filter(l => (l.status || 'New') === 'New').length;
    const inProgressCount = myLeads.filter(l =>
      ['Contacted', 'Follow-up', 'Interested', 'Qualified', 'Application Started'].includes(l.status)
    ).length;

    const todayStr = new Date().toISOString().split('T')[0];
    const followUpDueCount = myLeads.filter(
      l =>
        (l.nextFollowUpDate && l.nextFollowUpDate.startsWith(todayStr)) ||
        l.status === 'Follow-up'
    ).length;

    const hotOrInterestedCount = myLeads.filter(
      l =>
        l.priority === 'HOT' ||
        l.status === 'Interested' ||
        l.status === 'Qualified' ||
        l.status === 'Application Started'
    ).length;

    const convertedCount = Math.max(
      myLeads.filter(l => l.status === 'Converted').length,
      myStudents.length
    );

    const activeSheets = Array.from(new Set(myLeads.map(l => getLeadSheetName(l)).filter(Boolean)));
    const primaryDestination =
      activeSheets.length > 0
        ? activeSheets.join(' • ')
        : myAssignedSheetNames.length > 0
          ? myAssignedSheetNames.map(s => s.toUpperCase()).join(' • ')
          : 'All Assigned Leads';

    return {
      totalAssigned: myLeads.length,
      newLeadsCount,
      inProgressCount,
      followUpDueCount,
      hotOrInterestedCount,
      convertedCount,
      primaryDestination,
    };
  }, [leads, students, sheetAssignments, role, staffId, staffReferral]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const formattedDate = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  if (!mode) return null;

  // MODE 1: Interactive 3D Hanging VIP Employee Lanyard Pass (White Background + Hanging Card)
  if (mode === 'lanyard') {
    const roleTitle =
      role === 'admin'
        ? 'Admin'
        : role === 'processor'
        ? 'Processor'
        : role === 'agent'
        ? 'Agent'
        : 'Consultant';

    const memberSince =
      (currentUser as any)?.joiningDate ||
      staffUser?.joiningDate ||
      formattedDate;

    return (
      <div className="fixed inset-0 z-50 bg-white/95 backdrop-blur-md flex items-center justify-center overflow-hidden animate-in fade-in duration-200">
        {/* Low-Opacity i3 Logo Watermark on White Background */}
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-0 overflow-hidden">
          <img
            src="/i3_logo-removebg-preview.png"
            alt=""
            aria-hidden="true"
            className="w-[500px] sm:w-[680px] max-w-[85vw] object-contain opacity-[0.07] select-none"
          />
        </div>

        {/* Top Bar Controls */}
        <div className="fixed top-4 inset-x-4 sm:inset-x-6 z-50 flex items-center justify-between max-w-5xl mx-auto">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white text-slate-700 border border-slate-200 text-xs font-medium shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>3D Consultant Pass — Drag card to swing</span>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shadow-md transition-all cursor-pointer"
          >
            <X className="w-4 h-4" /> Close Pass
          </button>
        </div>

        {/* 3D Hanging Lanyard Pass with Complete, Perfectly Aligned Profile Info */}
        <div className="relative z-10 w-full">
          <KernLanyardPass strapText="i3 GLOBAL EDUCATION">
            <div className="w-[340px] sm:w-[375px] bg-[#121316] text-[#F2F1EC] rounded-[22px] shadow-[0_28px_70px_rgba(15,23,42,0.4)] border border-white/15 overflow-hidden relative">
              {/* Top Accent Strip */}
              <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-indigo-400 to-emerald-400" />

              {/* Lanyard Punch Hole & Brand Header */}
              <div className="pt-3 pb-2.5 px-5 flex flex-col items-center border-b border-white/10 bg-white/[0.02]">
                <div className="w-14 h-2.5 rounded-full bg-white/90 shadow-inner border border-slate-300 mb-2.5" />
                <div className="w-full flex items-center justify-between">
                  <div className="bg-white px-2 py-1.5 rounded-xl shadow-xs flex items-center justify-center">
                    <img
                      src="/i3_logo-removebg-preview.png"
                      alt="i3 Global Education"
                      className="h-6 w-auto object-contain"
                    />
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Active Verified
                    </div>
                    <p className="text-[10px] text-[#F2F1EC]/60 mt-0.5 font-mono">
                      {formattedDate}
                    </p>
                  </div>
                </div>
              </div>

              {/* Profile Card Body */}
              <div className="px-5 py-3.5 space-y-3">
                {/* Avatar + Main Name + Designation */}
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <img
                      src={
                        currentUser?.avatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'
                      }
                      alt={userName}
                      className="w-13 h-13 rounded-2xl object-cover ring-2 ring-white/20 shadow-md"
                    />
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#121316] flex items-center justify-center">
                      <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-300 text-[10px] font-semibold uppercase tracking-wider">
                      <ShieldCheck className="w-3 h-3 text-blue-400" /> {roleTitle}
                    </span>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-white mt-0.5 truncate">
                      {userName}
                    </h2>
                    <p className="text-[11px] text-white/60 truncate flex items-center gap-1 mt-0.5">
                      <Award className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="truncate">{designation}</span>
                    </p>
                  </div>
                </div>

                {/* Fully Aligned Profile Information Rows */}
                <div className="rounded-xl bg-white/[0.04] border border-white/10 divide-y divide-white/[0.06] text-xs overflow-hidden">
                  {/* Pass / Referral ID */}
                  <div className="flex items-center justify-between px-3.5 py-2 gap-2">
                    <span className="text-white/50 flex items-center gap-1.5 shrink-0 text-[11px]">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Pass ID:
                    </span>
                    <span className="font-mono font-semibold text-emerald-400 truncate text-[11px]">
                      {staffReferral}
                    </span>
                  </div>

                  {/* Email */}
                  <div className="flex items-center justify-between px-3.5 py-2 gap-2">
                    <span className="text-white/50 flex items-center gap-1.5 shrink-0 text-[11px]">
                      <Mail className="w-3.5 h-3.5 text-blue-400" /> Email:
                    </span>
                    <span className="font-medium text-white/90 truncate text-[11px]" title={userEmail}>
                      {userEmail}
                    </span>
                  </div>

                  {/* Contact Number */}
                  <div className="flex items-center justify-between px-3.5 py-2 gap-2">
                    <span className="text-white/50 flex items-center gap-1.5 shrink-0 text-[11px]">
                      <Phone className="w-3.5 h-3.5 text-cyan-400" /> Contact:
                    </span>
                    <span className="font-medium text-white/90 truncate text-[11px] font-mono">
                      {userPhone}
                    </span>
                  </div>

                  {/* Work Station */}
                  <div className="flex items-center justify-between px-3.5 py-2 gap-2">
                    <span className="text-white/50 flex items-center gap-1.5 shrink-0 text-[11px]">
                      <Building2 className="w-3.5 h-3.5 text-amber-400" /> Station:
                    </span>
                    <span className="font-medium text-white/90 truncate text-[11px]">
                      {officeLocation}
                    </span>
                  </div>

                  {/* Department */}
                  <div className="flex items-center justify-between px-3.5 py-2 gap-2">
                    <span className="text-white/50 flex items-center gap-1.5 shrink-0 text-[11px]">
                      <Briefcase className="w-3.5 h-3.5 text-purple-400" /> Department:
                    </span>
                    <span className="font-medium text-white/90 truncate text-[11px]">
                      {department}
                    </span>
                  </div>

                  {/* Joining / Issued Date */}
                  <div className="flex items-center justify-between px-3.5 py-2 gap-2">
                    <span className="text-white/50 flex items-center gap-1.5 shrink-0 text-[11px]">
                      <Calendar className="w-3.5 h-3.5 text-rose-400" /> Member Since:
                    </span>
                    <span className="font-medium text-white/90 truncate text-[11px]">
                      {memberSince}
                    </span>
                  </div>
                </div>
              </div>

              {/* Barcode & Security Stamp Footer */}
              <div className="px-5 pt-2 pb-3.5 border-t border-white/10 flex items-end justify-between bg-white/[0.02]">
                <div>
                  <div className="flex items-center gap-[1.5px] opacity-80 mb-1" aria-hidden="true">
                    {[2, 1, 3, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2].map((w, idx) => (
                      <span
                        key={idx}
                        className={idx % 2 === 0 ? 'bg-[#F2F1EC]' : 'bg-transparent'}
                        style={{ width: `${w * 2}px`, height: '17px', display: 'inline-block' }}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] font-mono tracking-[0.16em] text-[#F2F1EC]/45 uppercase">
                    {staffReferral}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold tracking-widest text-emerald-400 block">
                    AUTHORIZED
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-white/40 block">
                    i3 SECURE PASS
                  </span>
                </div>
              </div>
            </div>
          </KernLanyardPass>
        </div>
      </div>
    );
  }

  // MODE 2: Clean White, Professional & Responsive Daily Mission Boarding Pass Modal
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white text-slate-800 rounded-2xl sm:rounded-3xl shadow-[0_24px_60px_rgba(15,23,42,0.18)] border border-slate-200/90 overflow-hidden my-auto animate-in zoom-in-95 duration-200">
        {/* Low-Opacity i3 Logo Watermark on Clean White Background */}
        <img
          src="/i3_logo-removebg-preview.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-4 bottom-4 w-56 sm:w-64 h-56 sm:h-64 object-contain opacity-[0.045]"
        />

        {/* Subtle Top Accent Line */}
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500" />

        {/* Boarding Pass Header */}
        <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-slate-100 flex items-start sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-slate-50 border border-slate-200/80 p-2 rounded-xl shadow-2xs shrink-0">
              <img
                src="/i3_logo-removebg-preview.png"
                alt="i3 Global Education"
                className="h-7 sm:h-8 w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-blue-600">
                <Plane className="w-3.5 h-3.5" /> Daily Mission Boarding Pass
              </span>
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 truncate">
                {greeting}, {userName}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-500 hover:text-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Boarding Pass Route Strip (Departure -> Active Desk / Sheet) */}
        <div className="px-5 sm:px-7 py-3.5 bg-slate-50/80 border-b border-dashed border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative z-10">
          <div className="flex items-center justify-between sm:block">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-normal block">
              Departure Station
            </span>
            <span className="text-xs sm:text-sm font-medium text-slate-700 flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" /> {officeLocation}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-slate-300">
            <span className="w-8 h-[1px] bg-slate-200" />
            <Plane className="w-4 h-4 text-blue-500" />
            <span className="w-8 h-[1px] bg-slate-200" />
          </div>

          <div className="flex items-center justify-between sm:block sm:text-right">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-normal block">
              Active Desk / Sheet
            </span>
            <span className="text-xs sm:text-sm font-medium text-emerald-700 flex items-center sm:justify-end gap-1.5 mt-0.5">
              <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {stats.primaryDestination}
            </span>
          </div>
        </div>

        {/* Live Original Data Counters (Clean Light Typography, Not Heavy Bold) */}
        <div className="p-5 sm:p-7 space-y-5 relative z-10">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {/* Total / New Leads */}
            <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 transition-all hover:border-blue-200">
              <div className="flex items-center justify-between text-blue-600 mb-1.5">
                <Sparkles className="w-4 h-4" />
                <span className="text-[10px] font-medium uppercase tracking-wider bg-blue-100/80 text-blue-700 px-1.5 py-0.5 rounded">
                  New
                </span>
              </div>
              <p className="text-2xl font-semibold text-slate-900 leading-none">{stats.newLeadsCount}</p>
              <p className="text-[11px] text-slate-500 font-normal mt-1.5">
                Fresh Leads ({stats.totalAssigned} Total)
              </p>
            </div>

            {/* Follow-ups / In Progress */}
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-100 transition-all hover:border-amber-200">
              <div className="flex items-center justify-between text-amber-600 mb-1.5">
                <PhoneCall className="w-4 h-4" />
                <span className="text-[10px] font-medium uppercase tracking-wider bg-amber-100/80 text-amber-700 px-1.5 py-0.5 rounded">
                  Active
                </span>
              </div>
              <p className="text-2xl font-semibold text-slate-900 leading-none">
                {stats.followUpDueCount > 0 ? stats.followUpDueCount : stats.inProgressCount}
              </p>
              <p className="text-[11px] text-slate-500 font-normal mt-1.5">
                {stats.followUpDueCount > 0 ? 'Follow-up Calls Due' : 'In-Progress Leads'}
              </p>
            </div>

            {/* Hot / Interested */}
            <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-100 transition-all hover:border-rose-200">
              <div className="flex items-center justify-between text-rose-600 mb-1.5">
                <Flame className="w-4 h-4" />
                <span className="text-[10px] font-medium uppercase tracking-wider bg-rose-100/80 text-rose-700 px-1.5 py-0.5 rounded">
                  Priority
                </span>
              </div>
              <p className="text-2xl font-semibold text-slate-900 leading-none">{stats.hotOrInterestedCount}</p>
              <p className="text-[11px] text-slate-500 font-normal mt-1.5">Hot & Interested</p>
            </div>

            {/* Converted / Registered Students */}
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100 transition-all hover:border-emerald-200">
              <div className="flex items-center justify-between text-emerald-600 mb-1.5">
                <Award className="w-4 h-4" />
                <span className="text-[10px] font-medium uppercase tracking-wider bg-emerald-100/80 text-emerald-700 px-1.5 py-0.5 rounded">
                  Clients
                </span>
              </div>
              <p className="text-2xl font-semibold text-slate-900 leading-none">{stats.convertedCount}</p>
              <p className="text-[11px] text-slate-500 font-normal mt-1.5">Converted Students</p>
            </div>
          </div>

          {/* Summary Bar */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0">
                {stats.newLeadsCount > 0 ? <Target className="w-4 h-4" /> : <Users className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-slate-800 truncate">
                  {stats.newLeadsCount > 0
                    ? `${stats.newLeadsCount} fresh student leads aap ke ${stats.primaryDestination} desk par ready hain.`
                    : `Total ${stats.totalAssigned} student leads aap ke desk par assigned hain.`}
                </p>
                <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                  Status update aur WhatsApp quick templates aap ke leads table me active hain.
                </p>
              </div>
            </div>
          </div>

          {/* Responsive Action Footer */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              Stay on Overview
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(role === 'admin' ? '/admin/google-forms' : '/staff/leads');
              }}
              className="w-full sm:flex-1 flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Open My Leads & Start Day</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VipPassSurpriseModal;
