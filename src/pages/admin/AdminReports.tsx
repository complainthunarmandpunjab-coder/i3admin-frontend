import React, { useMemo, useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { StatCard } from '../../components/ui/StatCard';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import {
  Users,
  FileText,
  CheckCircle,
  Download,
  Building2,
  Layers,
  TrendingUp,
  BarChart3,
  Percent,
  Search,
  UserCheck,
  Activity as ActivityIcon,
  Clock,
  GraduationCap,
  Eye
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

export const AdminReports: React.FC = () => {
  const { students, applications, staffList, leads, sheetAssignments, activities, processors } = useAppStore();

  const [roleFilter, setRoleFilter] = useState<'ALL' | 'STAFF' | 'AGENT' | 'PROCESSOR'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);

  const totalLeads = leads.length;
  const totalStudents = students.length;
  const totalApps = applications.length;
  const approvedApps = applications.filter(a =>
    ['Unconditional Offer', 'Visa Approved', 'Completed'].includes(a.status)
  ).length;

  // Global conversion rate
  const globalConvertedLeads = leads.filter(l => l.status === 'Converted').length;
  const globalConversionRate = totalLeads > 0 ? Math.round((globalConvertedLeads / totalLeads) * 100) : 0;

  // 1. Comprehensive 3-Roles (Consultant, Agent, Processor) Team Analytics
  const team3RolesAnalytics = useMemo(() => {
    // Collect all members from staffList
    const membersMap = new Map<string, any>();

    staffList.forEach(s => {
      const roleLower = (s.role || 'staff').toLowerCase();
      const normalizedRole = roleLower === 'processor'
        ? 'PROCESSOR'
        : roleLower === 'agent'
        ? 'AGENT'
        : 'STAFF';

      membersMap.set(s.id, {
        id: s.id,
        name: s.name,
        email: s.email,
        phone: s.phone,
        office: s.office || 'Lahore HQ',
        city: s.city || 'Lahore',
        liveLocation: s.liveLocation || '',
        avatar: s.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
        designation: s.designation,
        referralNumber: s.referralNumber || '',
        role: normalizedRole,
        consultantName: s.consultantName || '',
        rating: s.rating !== undefined ? Number(s.rating) : 5
      });
    });

    // Also include any processor from `processors` array if not already present
    (processors || []).forEach(p => {
      if (!membersMap.has(p.id)) {
        membersMap.set(p.id, {
          id: p.id,
          name: p.name,
          email: p.email,
          phone: '',
          office: 'Lahore HQ',
          city: 'Lahore',
          liveLocation: 'Processing Center',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
          designation: 'Application Processor',
          referralNumber: 'PROC-HQ',
          role: 'PROCESSOR',
          consultantName: '',
          rating: 5
        });
      }
    });

    // Map each member with their assigned students, applications, status breakdown, and recent activities
    const list = Array.from(membersMap.values()).map(member => {
      // Students assigned
      let assignedStudents: any[] = [];
      if (member.role === 'PROCESSOR') {
        // Processors handle all forwarded/processing students
        assignedStudents = students.filter(st => st.forwardedToProcessor === true);
      } else {
        // Consultants & Agents match by staff ID or referral number
        assignedStudents = students.filter(st => {
          const matchStaffId = st.assignedStaffId === member.id;
          const matchRef = member.referralNumber && st.referralNumber === member.referralNumber;
          return matchStaffId || matchRef;
        });
      }

      // Applications linked
      let memberApps: any[] = [];
      if (member.role === 'PROCESSOR') {
        memberApps = applications.filter(a =>
          ['Under Review', 'Conditional Offer', 'Unconditional Offer', 'Visa Processing', 'Visa Approved'].includes(a.status)
        );
      } else {
        memberApps = applications.filter(a => {
          const matchRef = member.referralNumber && a.referralNumber === member.referralNumber;
          const matchStaffId = a.staffId === member.id;
          const matchName = member.name && a.staffName?.toLowerCase() === member.name.toLowerCase();
          return matchRef || matchStaffId || matchName;
        });
      }

      // Status breakdown
      const statusCounts = {
        underReview: memberApps.filter(a => ['Submitted', 'Under Review', 'Pending Docs'].includes(a.status)).length,
        conditionalOffer: memberApps.filter(a => a.status === 'Conditional Offer').length,
        unconditionalOffer: memberApps.filter(a => a.status === 'Unconditional Offer').length,
        visaProcessing: memberApps.filter(a => ['Fee Paid / CAS Issued', 'Visa Processing'].includes(a.status)).length,
        visaApproved: memberApps.filter(a => ['Visa Approved', 'Completed', 'Enrolled'].includes(a.status)).length,
        totalSuccessful: memberApps.filter(a => ['Unconditional Offer', 'Visa Approved', 'Completed', 'Enrolled'].includes(a.status)).length
      };

      // Recent activities for this actor
      const memberActivities = (activities || [])
        .filter(act => {
          const matchActorId = act.actorId === member.id;
          const matchActorName = member.name && act.actorName?.toLowerCase() === member.name.toLowerCase();
          return matchActorId || matchActorName;
        })
        .slice(0, 5);

      return {
        ...member,
        assignedStudents,
        totalStudentsCount: assignedStudents.length,
        totalAppsCount: memberApps.length,
        statusCounts,
        recentActivities: memberActivities
      };
    });

    return list.sort((a, b) => b.totalStudentsCount - a.totalStudentsCount);
  }, [staffList, processors, students, applications, activities]);

  // Filtered members for rendering
  const filteredTeam = useMemo(() => {
    return team3RolesAnalytics.filter(m => {
      // Role filter
      if (roleFilter !== 'ALL' && m.role !== roleFilter) return false;
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = m.name?.toLowerCase().includes(q);
        const matchEmail = m.email?.toLowerCase().includes(q);
        const matchRef = m.referralNumber?.toLowerCase().includes(q);
        const matchCity = m.city?.toLowerCase().includes(q);
        return matchName || matchEmail || matchRef || matchCity;
      }
      return true;
    });
  }, [team3RolesAnalytics, roleFilter, searchQuery]);

  // Role counters
  const consultantsCount = team3RolesAnalytics.filter(m => m.role === 'STAFF').length;
  const agentsCount = team3RolesAnalytics.filter(m => m.role === 'AGENT').length;
  const processorsCount = team3RolesAnalytics.filter(m => m.role === 'PROCESSOR').length;

  // Helper to extract lead sheet or country destination
  const getLeadDestination = (lead: any): string => {
    if (lead.sheetName && lead.sheetName.trim()) {
      const s = lead.sheetName.trim().toLowerCase();
      if (!s.includes('active') && !s.includes('sheet') && s.length > 2) {
        return lead.sheetName.trim();
      }
    }
    if (lead.country && lead.country.trim()) return lead.country.trim();
    if (lead.campaignName && lead.campaignName.trim()) return lead.campaignName.trim();
    return lead.sheetName || 'General Inquiries';
  };

  // Comprehensive Consultant Sheet Allocation & Progress Breakdown
  const consultantSheetAnalytics = useMemo(() => {
    const staffMap = new Map<
      string,
      {
        staffId: string;
        staffName: string;
        referralNumber: string;
        designation: string;
        office: string;
        assignedSheets: string[];
        totalLeads: number;
        newLeads: number;
        inProgressLeads: number;
        convertedLeads: number;
        lostLeads: number;
        completionRate: number;
      }
    >();

    staffList.forEach(staff => {
      const assignedSheets = (sheetAssignments || [])
        .filter((sa: any) => {
          const saStaffId = sa.assignedStaffId?._id || sa.assignedStaffId;
          return saStaffId === staff.id;
        })
        .map((sa: any) => sa.sheetName);

      staffMap.set(staff.id, {
        staffId: staff.id,
        staffName: staff.name,
        referralNumber: staff.referralNumber || '',
        designation: staff.designation || 'Education Consultant',
        office: staff.office || 'Lahore HQ',
        assignedSheets,
        totalLeads: 0,
        newLeads: 0,
        inProgressLeads: 0,
        convertedLeads: 0,
        lostLeads: 0,
        completionRate: 0
      });
    });

    leads.forEach(lead => {
      const staffId = typeof lead.assignedStaffId === 'object' && lead.assignedStaffId !== null
        ? (lead.assignedStaffId as any)._id
        : lead.assignedStaffId;

      if (!staffId) return;

      let entry = staffMap.get(staffId);
      if (!entry) {
        const staffObj = staffList.find(s => s.id === staffId);
        entry = {
          staffId,
          staffName: staffObj?.name || 'Assigned Consultant',
          referralNumber: staffObj?.referralNumber || '',
          designation: staffObj?.designation || 'Staff',
          office: staffObj?.office || 'Lahore HQ',
          assignedSheets: [],
          totalLeads: 0,
          newLeads: 0,
          inProgressLeads: 0,
          convertedLeads: 0,
          lostLeads: 0,
          completionRate: 0
        };
        staffMap.set(staffId, entry);
      }

      entry.totalLeads += 1;
      const status = lead.status;
      if (status === 'New') {
        entry.newLeads += 1;
      } else if (status === 'Converted') {
        entry.convertedLeads += 1;
      } else if (status === 'Lost') {
        entry.lostLeads += 1;
      } else {
        entry.inProgressLeads += 1;
      }

      const dest = getLeadDestination(lead);
      if (dest && !entry.assignedSheets.includes(dest)) {
        entry.assignedSheets.push(dest);
      }
    });

    return Array.from(staffMap.values())
      .map(item => {
        const rate = item.totalLeads > 0 ? Math.round((item.convertedLeads / item.totalLeads) * 100) : 0;
        return {
          ...item,
          completionRate: rate
        };
      })
      .sort((a, b) => b.totalLeads - a.totalLeads);
  }, [leads, staffList, sheetAssignments]);

  // Chart data for lead pipeline distribution
  const leadPipelineChartData = useMemo(() => {
    return consultantSheetAnalytics.map(c => ({
      name: c.staffName.split(' ')[0] || c.staffName,
      fullName: c.staffName,
      Converted: c.convertedLeads,
      'Active Follow-up': c.inProgressLeads,
      'New (Pending)': c.newLeads,
      Lost: c.lostLeads
    }));
  }, [consultantSheetAnalytics]);

  // Chart data for application submissions & approvals
  const staffAppReportData = useMemo(() => {
    return staffList.map(st => {
      const apps = applications.filter(a => a.referralNumber === st.referralNumber);
      return {
        name: st.name.split(' ')[0],
        code: st.referralNumber,
        totalApps: apps.length,
        approved: apps.filter(a =>
          ['Unconditional Offer', 'Visa Approved', 'Completed'].includes(a.status)
        ).length
      };
    });
  }, [staffList, applications]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            Organization Master Reports
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Executive performance analytics, team student portfolios, consultant sheet allocations, and live audit tracking.
          </p>
        </div>
        <Button size="sm" variant="outline" icon={<Download className="w-4 h-4" />}>
          Export Master PDF Report
        </Button>
      </div>

      {/* High-Level Executive Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <StatCard title="Total Leads" value={totalLeads} icon={<Users className="w-5 h-5" />} accentColor="purple" />
        <StatCard title="Total Students" value={totalStudents} icon={<FileText className="w-5 h-5" />} accentColor="blue" />
        <StatCard title="Total Apps" value={totalApps} icon={<Building2 className="w-5 h-5" />} accentColor="amber" />
        <StatCard title="Approved Apps" value={approvedApps} icon={<CheckCircle className="w-5 h-5" />} accentColor="emerald" />
        <StatCard title="Lead Conversion" value={`${globalConversionRate}%`} icon={<Percent className="w-5 h-5" />} accentColor="blue" />
      </div>

      {/* ========================================================================= */}
      {/* NEW SECTION: TEAM STUDENT PORTFOLIO & LIVE ACTIVITIES (CONSULTANT, AGENT, PROCESSOR) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Section Header */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl shadow-inner">
              <UserCheck className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Team Operations & Student Lifecycle Tracker
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Real-time breakdown of assigned students, application stage progression, and live logged activities across <strong>Consultants</strong>, <strong>Agents</strong>, and <strong>Processors</strong>.
              </p>
            </div>
          </div>

          {/* Quick Search */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member, email, ref..."
              className="w-full pl-9 pr-3 py-2 bg-white/10 border border-white/20 rounded-xl text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:bg-white/15 transition-all"
            />
          </div>
        </div>

        {/* Role Tabs Filter */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setRoleFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                roleFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
              }`}
            >
              All Team Members ({team3RolesAnalytics.length})
            </button>
            <button
              onClick={() => setRoleFilter('STAFF')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                roleFilter === 'STAFF'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-blue-700 hover:bg-blue-50 border border-blue-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              Consultants ({consultantsCount})
            </button>
            <button
              onClick={() => setRoleFilter('AGENT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                roleFilter === 'AGENT'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Agents ({agentsCount})
            </button>
            <button
              onClick={() => setRoleFilter('PROCESSOR')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                roleFilter === 'PROCESSOR'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white text-purple-700 hover:bg-purple-50 border border-purple-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-purple-400" />
              Processors ({processorsCount})
            </button>
          </div>

          <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2">
            <span>Showing <strong>{filteredTeam.length}</strong> of <strong>{team3RolesAnalytics.length}</strong> active staff</span>
          </div>
        </div>

        {/* Detailed Team Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Team Member & Role</th>
                <th className="px-4 py-3 text-center">Assigned Students</th>
                <th className="px-4 py-3 text-center">Applications Total</th>
                <th className="px-4 py-3">Stage Progression (Current Status)</th>
                <th className="px-4 py-3">Recent Activities (Audit Trail)</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredTeam.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400 italic">
                    No matching team members found for this filter.
                  </td>
                </tr>
              ) : (
                filteredTeam.map((member) => {
                  const isAgent = member.role === 'AGENT';
                  const isProcessor = member.role === 'PROCESSOR';

                  const latestActivity = member.recentActivities?.[0];

                  return (
                    <tr key={member.id} className="hover:bg-slate-50/90 transition-colors">
                      {/* Member Info & Role */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={member.avatar}
                            alt={member.name}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-100 shadow-xs shrink-0"
                            onError={(e: any) => {
                              e.target.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250';
                            }}
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 text-sm">{member.name}</span>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                  isProcessor
                                    ? 'bg-purple-100 text-purple-700 border border-purple-200'
                                    : isAgent
                                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                    : 'bg-blue-100 text-blue-700 border border-blue-200'
                                }`}
                              >
                                {isProcessor ? 'Processor' : isAgent ? 'Agent' : 'Consultant'}
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                              Ref: <span className="text-slate-800 font-semibold">{member.referralNumber || 'HQ'}</span> • {member.office}
                            </div>

                            {isAgent && member.consultantName && (
                              <div className="text-[10px] text-indigo-600 font-medium">
                                Consultant: <strong>{member.consultantName}</strong>
                              </div>
                            )}

                            {member.liveLocation && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                📍 {member.liveLocation}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Total Assigned Students */}
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex flex-col items-center justify-center p-2 rounded-xl bg-blue-50/80 border border-blue-100 min-w-16">
                          <span className="text-lg font-black text-blue-700">{member.totalStudentsCount}</span>
                          <span className="text-[9px] uppercase font-bold text-blue-500 tracking-wider">Students</span>
                        </div>
                      </td>

                      {/* Total Applications */}
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex flex-col items-center justify-center p-2 rounded-xl bg-slate-50 border border-slate-200 min-w-16">
                          <span className="text-lg font-black text-slate-800">{member.totalAppsCount}</span>
                          <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Apps</span>
                        </div>
                      </td>

                      {/* Current Status Breakdown */}
                      <td className="px-4 py-3">
                        <div className="space-y-1.5 min-w-[200px]">
                          <div className="flex flex-wrap gap-1 text-[10px]">
                            {member.statusCounts.underReview > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                                ⏳ Review: {member.statusCounts.underReview}
                              </span>
                            )}
                            {member.statusCounts.conditionalOffer > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                                📜 Cond. Offer: {member.statusCounts.conditionalOffer}
                              </span>
                            )}
                            {member.statusCounts.unconditionalOffer > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                                🎓 Uncond. Offer: {member.statusCounts.unconditionalOffer}
                              </span>
                            )}
                            {member.statusCounts.visaProcessing > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                                ✈️ Visa Proc: {member.statusCounts.visaProcessing}
                              </span>
                            )}
                            {member.statusCounts.visaApproved > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                🎉 Approved: {member.statusCounts.visaApproved}
                              </span>
                            )}
                            {member.totalAppsCount === 0 && (
                              <span className="text-[11px] text-slate-400 italic">No applications processed yet</span>
                            )}
                          </div>

                          {/* Progress bar */}
                          {member.totalAppsCount > 0 && (
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${Math.min(
                                      Math.round((member.statusCounts.totalSuccessful / member.totalAppsCount) * 100),
                                      100
                                    )}%`
                                  }}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-slate-600">
                                {Math.round((member.statusCounts.totalSuccessful / member.totalAppsCount) * 100)}%
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Recent Activities */}
                      <td className="px-4 py-3">
                        <div className="max-w-xs space-y-1">
                          {latestActivity ? (
                            <div className="text-[11px]">
                              <div className="flex items-center gap-1.5 text-indigo-600 font-semibold">
                                <ActivityIcon className="w-3 h-3 shrink-0" />
                                <span className="truncate">{latestActivity.action || 'Activity Update'}</span>
                                <span className="text-[9px] text-slate-400 font-normal shrink-0">
                                  {latestActivity.timestamp?.slice(-8) || 'Recently'}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-600 line-clamp-1 mt-0.5">
                                {latestActivity.details || 'Updated record details'}
                              </p>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-300 shrink-0" />
                              <span>Active in system • Ready for new intake</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMember(member);
                            setIsDossierModalOpen(true);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Dossier</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Consultant Sheet Assignments, Pipeline Progress & Status Breakdown Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 border border-indigo-400/30 rounded-lg">
              <Layers className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">
                Consultant Sheet Allocations & Pipeline Performance
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Assigned campaign sheets, lead processing progress, lifecycle status breakdown, and conversion rates.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold rounded-full self-start sm:self-auto">
            Live Stream Distribution
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Consultant / Advisor</th>
                <th className="px-4 py-3">Assigned Sheets & Streams</th>
                <th className="px-4 py-3 text-center">Total Leads</th>
                <th className="px-4 py-3 text-center">New Pending</th>
                <th className="px-4 py-3 text-center">Active Follow-up</th>
                <th className="px-4 py-3 text-center">Converted</th>
                <th className="px-4 py-3 text-center">Lost</th>
                <th className="px-4 py-3 text-right">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {consultantSheetAnalytics.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 italic">
                    No consultant assignments recorded in the database.
                  </td>
                </tr>
              ) : (
                consultantSheetAnalytics.map(c => (
                  <tr key={c.staffId} className="hover:bg-slate-50/80 transition-colors">
                    {/* Consultant Info */}
                    <td className="px-4 py-3 font-medium">
                      <div className="font-bold text-slate-900">{c.staffName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Ref: {c.referralNumber || 'N/A'} • {c.office}
                      </div>
                    </td>

                    {/* Assigned Sheet Tags */}
                    <td className="px-4 py-3">
                      {c.assignedSheets.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {c.assignedSheets.map((sheet, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-semibold rounded border border-blue-200 flex items-center gap-1"
                            >
                              <Layers className="w-2.5 h-2.5 text-blue-500" />
                              {sheet}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Unassigned stream</span>
                      )}
                    </td>

                    {/* Total Leads */}
                    <td className="px-4 py-3 text-center font-bold text-slate-900">{c.totalLeads}</td>
                    {/* New Pending */}
                    <td className="px-4 py-3 text-center text-blue-600 font-semibold">{c.newLeads}</td>
                    {/* Active Follow-up */}
                    <td className="px-4 py-3 text-center text-amber-600 font-semibold">{c.inProgressLeads}</td>
                    {/* Converted */}
                    <td className="px-4 py-3 text-center text-emerald-600 font-bold">{c.convertedLeads}</td>
                    {/* Lost */}
                    <td className="px-4 py-3 text-center text-rose-500 font-semibold">{c.lostLeads}</td>

                    {/* Completion / Conversion Rate */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            c.completionRate >= 50
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : c.completionRate >= 20
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {c.completionRate}%
                        </span>
                        <div className="w-16 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full"
                            style={{ width: `${Math.min(c.completionRate, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Analytics Graphs: Pipeline Distribution & Application Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graph 1: Lead Pipeline Lifecycle Distribution */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <span>Lead Pipeline Breakdown by Consultant</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Distribution of candidate leads across status lifecycles.
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadPipelineChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="Converted" fill="#10B981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Active Follow-up" fill="#F59E0B" radius={[3, 3, 0, 0]} />
                <Bar dataKey="New (Pending)" fill="#3B82F6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Lost" fill="#F43F5E" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2: Referral Applications Performance */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span>Application Approvals & Submissions</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Total university applications submitted and approvals secured.
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={staffAppReportData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="totalApps" fill="#3B82F6" name="Submitted Applications" radius={[4, 4, 0, 0]} />
                <Bar dataKey="approved" fill="#10B981" name="Approved Applications" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MEMBER DOSSIER & COMPLETE STUDENT LIFECYCLE MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isDossierModalOpen}
        onClose={() => setIsDossierModalOpen(false)}
        title={selectedMember ? `Portfolio & Audit Trail: ${selectedMember.name}` : 'Member Portfolio'}
      >
        {selectedMember && (
          <div className="space-y-5 text-xs max-h-[75vh] overflow-y-auto pr-1">
            {/* Header Card */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={selectedMember.avatar}
                  alt={selectedMember.name}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-indigo-400 shrink-0"
                />
                <div>
                  <h3 className="font-bold text-sm text-white">{selectedMember.name}</h3>
                  <p className="text-slate-300 text-[11px] font-mono">
                    Ref: {selectedMember.referralNumber || 'HQ'} • {selectedMember.email}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                      {selectedMember.role}
                    </span>
                    <span className="text-amber-400 font-bold flex items-center gap-1 text-[10px]">
                      ⭐ {(selectedMember.rating || 5).toFixed(1)} / 5
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-2xl font-black text-emerald-400">{selectedMember.totalStudentsCount}</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">Students Assigned</div>
              </div>
            </div>

            {/* Assigned Students List */}
            <div>
              <h4 className="font-bold text-slate-800 text-xs mb-2 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-indigo-600" />
                <span>Assigned Students Portfolio ({selectedMember.assignedStudents.length})</span>
              </h4>

              {selectedMember.assignedStudents.length === 0 ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-400 italic text-xs">
                  No students currently assigned to this team member.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                  {selectedMember.assignedStudents.map((st: any) => (
                    <div key={st.id} className="p-2.5 bg-white hover:bg-slate-50 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{st.name}</p>
                        <p className="text-[10px] text-slate-500 font-mono">
                          {st.phone} • {st.preferredUniversity || 'University TBD'} ({st.country})
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        {st.status || 'Active'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Audit Activities Log */}
            <div>
              <h4 className="font-bold text-slate-800 text-xs mb-2 flex items-center gap-1.5">
                <ActivityIcon className="w-4 h-4 text-emerald-600" />
                <span>Recent Audit Actions & System Logs</span>
              </h4>

              {selectedMember.recentActivities.length === 0 ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-400 italic text-xs">
                  No activity actions recorded recently.
                </div>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {selectedMember.recentActivities.map((act: any, idx: number) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-bold text-[10px]">
                          {act.action || 'ACTIVITY'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {act.timestamp || 'Recent'}
                        </span>
                      </div>
                      <p className="text-slate-700 text-xs">{act.details || 'System operation executed.'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button size="sm" variant="outline" onClick={() => setIsDossierModalOpen(false)}>
                Close Dossier
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminReports;
