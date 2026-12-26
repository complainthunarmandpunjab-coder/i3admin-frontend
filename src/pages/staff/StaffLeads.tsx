import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import {
  FileSpreadsheet,
  CheckCircle2,
  PhoneCall,
  UserCheck,
  RefreshCw,
  StickyNote,
  Flame,
  Clock,
  CheckSquare,
  Target,
  Check
} from 'lucide-react';
import { WhatsAppButton } from '../../components/ui/WhatsAppButton';
import { LeadNotesModal } from '../../components/ui/LeadNotesModal';
import type { Lead, LeadStatus, LeadPriority } from '../../types';

export const StaffLeads: React.FC = () => {
  const { currentUser, leads, staffList, updateLeadStatus, updateLeadCustom, addLeadNote, convertLeadToStudent, sheetAssignments, fetchInitialData } = useAppStore();
  const matchedStaff = staffList.find(s =>
    (currentUser?.email && s.email?.toLowerCase() === currentUser.email?.toLowerCase()) ||
    (currentUser?.id && (s.id === currentUser.id || (s as any).userId === currentUser.id)) ||
    (currentUser?.name && s.name?.toLowerCase() === currentUser.name?.toLowerCase())
  );
  const staffId = matchedStaff?.id || currentUser?.id || '';
  const staffReferral = currentUser?.referralNumber || matchedStaff?.referralNumber || (currentUser as any)?.referralCode || '';

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [detailModalLead, setDetailModalLead] = useState<Lead | null>(null);
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Dedicated Notes modal state
  const [notesModalLead, setNotesModalLead] = useState<Lead | null>(null);

  // Quick Disposition Modal State
  const [quickDispLead, setQuickDispLead] = useState<Lead | null>(null);

  const handleStatusSelect = async (lead: Lead, status: LeadStatus) => {
    if (lead.status === status) return;
    try {
      if (status === 'Converted') {
        await convertLeadToStudent(lead.id);
        await fetchInitialData();
      } else {
        await updateLeadStatus(lead.id, status);
      }
    } catch (err: any) {
      alert(`Failed to update status: ${err.message || 'Error occurred'}`);
    }
  };

  const handlePrioritySelect = async (lead: Lead, priority: LeadPriority) => {
    try {
      await updateLeadCustom(lead.id, { priority });
    } catch (err: any) {
      alert(`Failed to update priority: ${err.message || 'Error'}`);
    }
  };

  const handleFollowUpDateChange = async (lead: Lead, dateStr: string) => {
    try {
      await updateLeadCustom(lead.id, { nextFollowUpDate: dateStr });
    } catch (err: any) {
      alert(`Failed to save follow-up date: ${err.message || 'Error'}`);
    }
  };

  const handleToggleChecklist = async (lead: Lead, itemKey: string) => {
    const currentChecklist = lead.checklist || {};
    const updated = { ...currentChecklist, [itemKey]: !currentChecklist[itemKey] };
    try {
      await updateLeadCustom(lead.id, { checklist: updated });
      if (detailModalLead && detailModalLead.id === lead.id) {
        setDetailModalLead({ ...detailModalLead, checklist: updated });
      }
    } catch (err: any) {
      alert(`Failed to update checklist: ${err.message || 'Error'}`);
    }
  };

  const handleQuickDisposition = async (lead: Lead, dispStatus: LeadStatus, dispNote: string) => {
    try {
      await updateLeadStatus(lead.id, dispStatus, dispNote);
      setQuickDispLead(null);
    } catch (err: any) {
      alert(`Error saving disposition: ${err.message || 'Error'}`);
    }
  };

  const leadStatuses: LeadStatus[] = [
    'New',
    'Contacted',
    'Follow-up',
    'Interested',
    'Qualified',
    'Application Started',
    'Converted',
    'Lost'
  ];

  // Filter sheets and assigned leads for this specific Consultant
  const safeLeads = Array.isArray(leads) ? leads : [];

  // Find sheet names auto-assigned to this consultant
  const myAssignedSheetNames = React.useMemo(() => {
    return (sheetAssignments || [])
      .filter((sa: any) => {
        const saStaffId = sa.assignedStaffId?._id || sa.assignedStaffId;
        return (
          (staffId && saStaffId === staffId) ||
          (currentUser?.id && saStaffId === currentUser.id) ||
          (staffReferral && sa.assignedReferralNumber?.toUpperCase() === staffReferral.toUpperCase())
        );
      })
      .map((sa: any) => String(sa.sheetName).toLowerCase());
  }, [sheetAssignments, staffId, staffReferral]);

  // Determine exact Sheet / Country name for a lead
  const getLeadSheetName = (lead: Lead): string => {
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
  };

  // Determine if a lead belongs to this consultant
  const isMyLead = (lead: Lead) => {
    const leadAssignedId = (lead.assignedStaffId as any)?._id || lead.assignedStaffId;
    if (leadAssignedId && ((staffId && leadAssignedId === staffId) || (currentUser?.id && leadAssignedId === currentUser.id))) {
      return true;
    }
    const dest = getLeadSheetName(lead).toLowerCase();
    const rawSheet = (lead.sheetName || '').toLowerCase();
    const rawCountry = (lead.country || '').toLowerCase();
    return myAssignedSheetNames.some((assigned) => {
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

  const myLeads = React.useMemo(() => {
    return safeLeads.filter(isMyLead);
  }, [safeLeads, staffId, myAssignedSheetNames]);

  // Group dynamic tabs for this consultant
  const dynamicTabs = React.useMemo(() => {
    const tabsSet = new Set<string>();
    myLeads.forEach((l) => {
      const dest = getLeadSheetName(l);
      if (dest) tabsSet.add(dest);
    });
    return Array.from(tabsSet).sort();
  }, [myLeads]);

  // Auto-select the consultant's primary assigned sheet (e.g. Hungary) if they only have 1 sheet
  React.useEffect(() => {
    if (dynamicTabs.length === 1 && activeTab === 'ALL') {
      setActiveTab(dynamicTabs[0]);
    }
  }, [dynamicTabs]);

  // Base leads for the currently selected sheet tab (used for accurate status counts)
  const sheetFilteredLeads = React.useMemo(() => {
    if (activeTab === 'ALL') return myLeads;
    return myLeads.filter((l) => getLeadSheetName(l).toLowerCase() === activeTab.toLowerCase());
  }, [myLeads, activeTab]);

  // Today's Follow-up Leads count
  const todayStr = new Date().toISOString().split('T')[0];
  const todayFollowUps = React.useMemo(() => {
    return sheetFilteredLeads.filter(l => l.nextFollowUpDate === todayStr);
  }, [sheetFilteredLeads, todayStr]);

  const displayedLeads = React.useMemo(() => {
    return sheetFilteredLeads.filter((l) => {
      let matchStatus = true;
      if (statusFilter === 'ALL') {
        matchStatus = true;
      } else if (statusFilter === 'PENDING') {
        matchStatus = l.status !== 'Converted' && l.status !== 'Lost';
      } else if (statusFilter === 'TODAY_FOLLOWUP') {
        matchStatus = l.nextFollowUpDate === todayStr;
      } else {
        matchStatus = (l.status || 'New').toLowerCase() === statusFilter.toLowerCase();
      }

      let matchPriority = true;
      if (priorityFilter !== 'ALL') {
        matchPriority = (l.priority || 'WARM').toUpperCase() === priorityFilter.toUpperCase();
      }

      return matchStatus && matchPriority;
    });
  }, [sheetFilteredLeads, statusFilter, priorityFilter, todayStr]);

  const handleConvertLead = async (lead: Lead) => {
    if (lead.status === 'New') {
      alert('⚠️ Cannot convert "New" lead! Please update the counseling status (e.g. Contacted, Qualified, or Interested) and write conversation notes first.');
      return;
    }
    if (!window.confirm(`Convert "${lead.name || 'this lead'}" to Real Student client under your referral code (${staffReferral})?\n\nThis will generate an official Application ID and move them to "My Clients".`)) return;
    try {
      const newStudent = await convertLeadToStudent(lead.id);
      if (newStudent) {
        alert(`Success! ${lead.name} has been converted into a Real Student Client with Application ID: ${newStudent.applicationId || 'APP-2026-XXXX'}. You can now manage their documents & application.`);
      }
    } catch (err: any) {
      alert(`Failed to convert lead: ${err.message || 'Error occurred'}`);
    }
  };

  const checklistItems = [
    { key: 'matric', label: 'Matric / O-Levels Marksheet' },
    { key: 'inter', label: 'Intermediate / A-Levels Result' },
    { key: 'bachelor', label: 'Bachelor Transcript / Degree' },
    { key: 'passport', label: 'Passport Scan Front & Back' },
    { key: 'cv', label: 'Updated Professional Resume / CV' },
    { key: 'ielts', label: 'IELTS / PTE / English Test Score' },
    { key: 'bank', label: 'Bank Statement / Financial Proof' }
  ];

  const columns: Column<Lead>[] = [
    {
      header: 'Student Info',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900 flex items-center gap-1.5">
            {item.name || 'Anonymous Student'}
            {item.platform && (
              <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${String(item.platform).toLowerCase().includes('ig') ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
                }`}>
                {String(item.platform).toUpperCase()}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">Date: {item.createdDate || 'N/A'}</div>
          {item.sheetName && (
            <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-semibold">
              Sheet: {item.sheetName}
            </span>
          )}
        </div>
      )
    },
    {
      header: 'Priority',
      accessor: (item) => {
        const priority = (item.priority || 'WARM').toUpperCase();
        return (
          <select
            value={priority}
            onChange={(e) => handlePrioritySelect(item, e.target.value as LeadPriority)}
            className={`text-[11px] font-bold px-2 py-1 rounded-md border cursor-pointer focus:outline-hidden transition-all shadow-2xs ${priority === 'HOT'
              ? 'bg-rose-50 text-rose-700 border-rose-300'
              : priority === 'COLD'
                ? 'bg-slate-100 text-slate-600 border-slate-300'
                : 'bg-amber-50 text-amber-700 border-amber-300'
              }`}
          >
            <option value="HOT">🔥 HOT</option>
            <option value="WARM">⚡ WARM</option>
            <option value="COLD">❄️ COLD</option>
          </select>
        );
      }
    },
    {
      header: 'Contact Details',
      accessor: (item) => (
        <div className="text-xs space-y-1">
          <div className="text-slate-800 font-medium truncate max-w-[150px]" title={item.email}>{item.email || '-'}</div>
          <div className="text-slate-600 font-mono flex items-center gap-1.5 flex-wrap">
            <PhoneCall className="w-3 h-3 text-slate-400 shrink-0" />
            <a href={`tel:${item.phone}`} className="hover:text-blue-600 hover:underline">{item.phone || '-'}</a>
            {item.phone && <WhatsAppButton phone={item.phone} name={item.name} country={item.country || item.sheetName} size="sm" />}
          </div>
        </div>
      )
    },
    {
      header: 'Counseling Status',
      accessor: (item) => {
        const currentStatus = item.status || 'New';
        return (
          <div className="flex items-center gap-1.5">
            <select
              value={currentStatus}
              onChange={(e) => {
                const nextStatus = e.target.value as LeadStatus;
                handleStatusSelect(item, nextStatus);
              }}
              className="text-xs font-semibold rounded-lg px-2.5 py-1 border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer shadow-2xs"
            >
              {leadStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setQuickDispLead(item)}
              title="1-Click Quick Call Disposition"
              className="p-1 rounded-md bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 transition-colors cursor-pointer"
            >
              <PhoneCall className="w-3 h-3" />
            </button>
          </div>
        );
      }
    },
    {
      header: 'Next Follow-up',
      accessor: (item) => {
        const dateVal = item.nextFollowUpDate || '';
        const isToday = dateVal === todayStr;
        return (
          <div className="space-y-0.5">
            <input
              type="date"
              value={dateVal}
              onChange={(e) => handleFollowUpDateChange(item, e.target.value)}
              className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border focus:ring-1 focus:ring-blue-500 focus:outline-hidden cursor-pointer ${isToday
                ? 'border-rose-400 bg-rose-50 text-rose-800 animate-pulse'
                : 'border-slate-300 bg-white text-slate-700'
                }`}
            />
            {isToday && (
              <span className="block text-[10px] font-bold text-rose-600">🔔 Call Today!</span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Docs Check',
      accessor: (item) => {
        const checkMap = item.checklist || {};
        const count = Object.values(checkMap).filter(Boolean).length;
        return (
          <button
            type="button"
            onClick={() => setDetailModalLead(item)}
            className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <CheckSquare className="w-3 h-3 text-indigo-600" />
            <span>{count}/7 Docs</span>
          </button>
        );
      }
    },
    {
      header: 'Notes',
      accessor: (item) => {
        const notesCount = Array.isArray(item.notes) ? item.notes.length : 0;
        return (
          <button
            type="button"
            onClick={() => setNotesModalLead(item)}
            title="View & Add Discussion Notes"
            className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-300 bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 text-slate-700 flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer active:scale-95"
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-500" />
            <span>Notes</span>
            {notesCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700">
                {notesCount}
              </span>
            )}
          </button>
        );
      }
    },
    {
      header: 'Action / Convert',
      accessor: (item) => {
        const isConverted = item.status === 'Converted';
        const isNew = item.status === 'New';
        return (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDetailModalLead(item)}
              className="text-xs py-1 px-2 h-7"
            >
              Details
            </Button>

            {isConverted ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> Client
              </span>
            ) : (
              <Button
                size="sm"
                variant="primary"
                disabled={isNew}
                onClick={() => handleConvertLead(item)}
                title={isNew ? 'Please update status and add counseling notes before converting' : 'Convert to Registered Student'}
                className={`text-xs py-1 px-2.5 h-7 flex items-center gap-1 font-semibold shadow-xs ${isNew
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed hover:bg-slate-200'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Convert
              </Button>
            )}
          </div>
        );
      }
    }
  ];

  // Daily target computation
  const convertedCount = myLeads.filter(l => l.status === 'Converted').length;
  const targetMonthly = 15;
  const targetPercent = Math.min(100, Math.round((convertedCount / targetMonthly) * 100));

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
            <h1 className="text-xl font-bold text-slate-900">Consultant Pro Lead Center</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs">
              Live Stream
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time Meta & Google Form submissions. Use 1-Click WhatsApp templates, prioritize Hot leads, and set call reminders.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={async () => {
              try {
                setIsRefreshing(true);
                // 1. Trigger the Google Apps Script Web App in background
                const webAppUrl = 'https://script.google.com/macros/s/AKfycbxATPcyFLsptC2Snaprbqhpunm1AXTu5YMERnmx7a5ZvCE4f41-3nAwWH5FXMAEJqe9xg/exec';
                fetch(webAppUrl, { method: 'GET', mode: 'no-cors' }).catch(() => { });

                // Wait 2.5 seconds for Google Sheet script to send rows to CRM Webhook
                await new Promise(r => setTimeout(r, 2500));

                // 2. Refresh CRM store
                await fetchInitialData();
              } catch (err: any) {
                console.error('Sync error:', err);
              } finally {
                setIsRefreshing(false);
              }
            }}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-emerald-300 hover:bg-emerald-50 text-xs font-semibold text-emerald-800 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
            title="Trigger Google Sheets Script & Sync All Leads into CRM"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600' : 'text-emerald-600'}`} />
            <span>{isRefreshing ? 'Syncing Sheet...' : 'Sync Sheet Leads'}</span>
          </button>

          <div className="text-right pl-3 border-l border-slate-200">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Referral Code</div>
            <div className="text-sm font-bold text-indigo-700 font-mono">{staffReferral}</div>
          </div>
        </div>
      </div>

      {/* Gamified Performance & Target Widget */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Monthly Target Progress */}
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-4 rounded-2xl shadow-md border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
              <span className="flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-400" /> Monthly Target
              </span>
              <span className="text-emerald-400 font-bold">{targetPercent}%</span>
            </div>
            <div className="text-2xl font-bold mt-1">
              {convertedCount} <span className="text-xs text-slate-400 font-normal">/ {targetMonthly} Students Converted</span>
            </div>
          </div>

          <div className="w-full bg-slate-800 rounded-full h-2.5 mt-3 overflow-hidden border border-slate-700">
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2.5 rounded-full transition-all duration-500 shadow-xs"
              style={{ width: `${targetPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Today's Follow-up Alert Card */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'TODAY_FOLLOWUP' ? 'ALL' : 'TODAY_FOLLOWUP')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${todayFollowUps.length > 0
            ? 'bg-gradient-to-br from-rose-50 to-orange-50 border-rose-200 shadow-xs hover:border-rose-400'
            : 'bg-white border-slate-200 shadow-xs'
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-rose-500" /> Today's Scheduled Calls
            </span>
            {todayFollowUps.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white animate-pulse">
                ACTION REQUIRED
              </span>
            )}
          </div>
          <div className="text-2xl font-bold text-rose-700 mt-2">{todayFollowUps.length} Calls</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {todayFollowUps.length > 0 ? 'Click to filter today\'s calls list' : 'No overdue calls for today'}
          </div>
        </div>

        {/* Hot Leads Quick Count */}
        <div
          onClick={() => setPriorityFilter(priorityFilter === 'HOT' ? 'ALL' : 'HOT')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${priorityFilter === 'HOT'
            ? 'bg-rose-50 border-rose-400 shadow-xs ring-2 ring-rose-200'
            : 'bg-white border-slate-200 shadow-xs hover:border-slate-300'
            }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-rose-500" /> High-Priority (Hot) Leads
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
              HIGH CONVERSION
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {myLeads.filter(l => l.priority === 'HOT').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {priorityFilter === 'HOT' ? 'Showing Hot Leads (Click to Reset)' : 'Click to show only Hot leads'}
          </div>
        </div>
      </div>

      {/* Modern Filter Strip */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sheet Selector */}
          {dynamicTabs.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">Sheet:</span>
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
                className="text-xs font-semibold rounded-xl pl-2.5 pr-8 py-1.5 border border-slate-300 bg-slate-50 hover:bg-white focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer shadow-2xs"
              >
                {dynamicTabs.length > 1 && (
                  <option value="ALL">🌐 All Assigned Sheets ({myLeads.length})</option>
                )}
                {dynamicTabs.map((tab) => {
                  const count = myLeads.filter((l) => getLeadSheetName(l).toLowerCase() === tab.toLowerCase()).length;
                  return (
                    <option key={tab} value={tab}>
                      📑 {tab} Sheet ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-semibold rounded-xl pl-2.5 pr-8 py-1.5 border border-slate-300 bg-slate-50 hover:bg-white focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer shadow-2xs"
            >
              <option value="ALL">📋 All Statuses ({sheetFilteredLeads.length})</option>
              <option value="PENDING">
                ⏳ Pending Action: {sheetFilteredLeads.filter(l => l.status !== 'Converted' && l.status !== 'Lost').length}
              </option>
              <option value="TODAY_FOLLOWUP">
                🔔 Today's Calls: {todayFollowUps.length}
              </option>
              {leadStatuses.map(st => (
                <option key={st} value={st}>
                  {st}: {sheetFilteredLeads.filter(l => (l.status || 'New') === st).length}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="text-xs font-semibold rounded-xl pl-2.5 pr-8 py-1.5 border border-slate-300 bg-slate-50 hover:bg-white focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer shadow-2xs"
            >
              <option value="ALL">All Priorities</option>
              <option value="HOT">🔥 HOT Leads</option>
              <option value="WARM">⚡ WARM Leads</option>
              <option value="COLD">❄️ COLD Leads</option>
            </select>
          </div>
        </div>

        {/* Summary Pill & Reset */}
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            Showing: {displayedLeads.length} of {sheetFilteredLeads.length} in {activeTab === 'ALL' ? 'All Sheets' : `${activeTab} Sheet`}
          </span>
          {(statusFilter !== 'ALL' || priorityFilter !== 'ALL') && (
            <button
              onClick={() => {
                setStatusFilter('ALL');
                setPriorityFilter('ALL');
              }}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 px-2 py-1 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Main Data Table */}
      <DataTable
        columns={columns}
        data={displayedLeads}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name || ''} ${item.email || ''} ${item.phone || ''} ${item.qualification || ''}`}
        searchPlaceholder="Search leads by student name, phone, email, qualification..."
      />

      {/* Quick Call Disposition Modal */}
      {quickDispLead && (
        <Modal
          isOpen={Boolean(quickDispLead)}
          onClose={() => setQuickDispLead(null)}
          title={`Quick Call Disposition - ${quickDispLead.name}`}
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">
              Select what happened during your call with <strong>{quickDispLead.name}</strong> to save log with 1-click:
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDisposition(quickDispLead, 'Contacted', 'Call Connected: Student is interested, briefed about programs and required documents.')}
                className="p-3 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold text-left transition-all cursor-pointer"
              >
                ✅ Call Connected & Briefed
              </button>

              <button
                type="button"
                onClick={() => handleQuickDisposition(quickDispLead, 'Follow-up', 'No Answer: Student did not pick up the phone. Left WhatsApp message.')}
                className="p-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-left transition-all cursor-pointer"
              >
                📞 Did Not Answer (No Reply)
              </button>

              <button
                type="button"
                onClick={() => handleQuickDisposition(quickDispLead, 'Follow-up', 'Busy / Requested Call Back: Student was at work/university, asked to call later.')}
                className="p-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-semibold text-left transition-all cursor-pointer"
              >
                ⏰ Asked to Call Back Later
              </button>

              <button
                type="button"
                onClick={() => handleQuickDisposition(quickDispLead, 'Follow-up', 'Number Switched Off / Out of Reach.')}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-left transition-all cursor-pointer"
              >
                📴 Switched Off / Network Issue
              </button>

              <button
                type="button"
                onClick={() => handleQuickDisposition(quickDispLead, 'Qualified', 'Profile Qualified: Meets academic criteria, proceeding for university options.')}
                className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-left transition-all cursor-pointer"
              >
                🎯 Qualified & Eligible
              </button>

              <button
                type="button"
                onClick={() => handleQuickDisposition(quickDispLead, 'Lost', 'Not Interested: Decided not to study abroad or financial constraints.')}
                className="p-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-left transition-all cursor-pointer"
              >
                ❌ Not Interested / Budget Issue
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Student Details & Document Checklist Modal */}
      {detailModalLead && (
        <Modal
          isOpen={Boolean(detailModalLead)}
          onClose={() => setDetailModalLead(null)}
          title={`Student File & Checklist - ${detailModalLead.name}`}
        >
          <div className="space-y-4 text-xs">
            {/* Student Basic Card */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Student Name:</span>
                <span className="font-bold text-slate-800 text-sm">{detailModalLead.name || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Phone:</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-semibold text-slate-800 font-mono">{detailModalLead.phone || 'N/A'}</span>
                  {detailModalLead.phone && (
                    <WhatsAppButton phone={detailModalLead.phone} name={detailModalLead.name} country={detailModalLead.country} size="sm" variant="full" />
                  )}
                </div>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Email:</span>
                <span className="font-semibold text-slate-800">{detailModalLead.email || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Target Country:</span>
                <span className="font-bold text-indigo-700">{detailModalLead.country || detailModalLead.sheetName || 'Study Abroad'}</span>
              </div>
            </div>

            {/* Document Checklist Section */}
            <div className="border border-slate-200 rounded-xl p-3.5 space-y-2 bg-white">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                  <span>Document Collection Checklist</span>
                </h4>
                <span className="text-[11px] font-bold text-slate-500">
                  {Object.values(detailModalLead.checklist || {}).filter(Boolean).length} / 7 Received
                </span>
              </div>

              <div className="space-y-1.5 pt-1">
                {checklistItems.map((item) => {
                  const isChecked = Boolean(detailModalLead.checklist && detailModalLead.checklist[item.key]);
                  return (
                    <label
                      key={item.key}
                      onClick={() => handleToggleChecklist(detailModalLead, item.key)}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer ${isChecked
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => { }}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span className="text-xs">{item.label}</span>
                      {isChecked && <Check className="w-3.5 h-3.5 text-emerald-600 ml-auto" />}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Conversation Notes Log */}
            <div className="border border-slate-200 rounded-xl p-3.5 space-y-2 bg-white">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <StickyNote className="w-4 h-4 text-amber-500" />
                  <span>Counseling Notes & History</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const item = detailModalLead;
                    setDetailModalLead(null);
                    setNotesModalLead(item);
                  }}
                  className="text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline"
                >
                  + Add New Note
                </button>
              </div>

              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {(detailModalLead.notes && detailModalLead.notes.length > 0) ? (
                  detailModalLead.notes.map((n, i) => (
                    <div key={i} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="font-bold text-slate-700">{n.authorName}</span>
                        <span>{n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}</span>
                      </div>
                      <p className="text-slate-700 text-xs mt-0.5">{n.content}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 text-xs italic">No notes recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Dedicated Notes Modal */}
      {(() => {
        const currentNotesLead = notesModalLead
          ? (safeLeads.find(l => l.id === notesModalLead.id) || notesModalLead)
          : null;

        return currentNotesLead ? (
          <LeadNotesModal
            isOpen={Boolean(currentNotesLead)}
            onClose={() => setNotesModalLead(null)}
            lead={currentNotesLead}
            onAddNote={async (leadId, noteText) => {
              await addLeadNote(leadId, noteText);
            }}
          />
        ) : null;
      })()}
    </div>
  );
};
