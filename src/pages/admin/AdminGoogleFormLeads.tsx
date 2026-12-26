import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import {
  FileSpreadsheet,
  ArrowRight,
  ExternalLink,
  GraduationCap,
  Calendar,
  CheckCircle2,
  Trash2,
  Info,
  UserCheck,
  Sparkles,
  RefreshCw,
  Users,
  BarChart3,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Layers,
  StickyNote
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { WhatsAppButton } from '../../components/ui/WhatsAppButton';
import { LeadNotesModal } from '../../components/ui/LeadNotesModal';
import type { Lead, LeadStatus } from '../../types';

export const AdminGoogleFormLeads: React.FC = () => {
  const {
    leads,
    staffList,
    sheetAssignments,
    updateLeadStatus,
    addLeadNote,
    assignLeadToStaff,
    assignEntireSheet,
    convertLeadToStudent,
    deleteRecord,
    fetchInitialData
  } = useAppStore();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [detailModalLead, setDetailModalLead] = useState<Lead | null>(null);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState(staffList[0]?.id || '');

  // Dedicated Notes modal state
  const [notesModalLead, setNotesModalLead] = useState<Lead | null>(null);

  // Assign Entire Sheet State
  const [isSheetAssignOpen, setIsSheetAssignOpen] = useState(false);
  const [sheetToAssign, setSheetToAssign] = useState<string>('');
  const [sheetAssignStaffId, setSheetAssignStaffId] = useState(staffList[0]?.id || '');
  const [isAssigningSheet, setIsAssigningSheet] = useState(false);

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

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLead) {
      await assignLeadToStaff(selectedLead.id, selectedStaffId);
      setIsAssignOpen(false);
      setSelectedLead(null);
    }
  };

  const handleAssignEntireSheetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetToAssign || !sheetAssignStaffId) return;
    try {
      setIsAssigningSheet(true);
      await assignEntireSheet(sheetToAssign, sheetAssignStaffId);
      const staffObj = staffList.find(s => s.id === sheetAssignStaffId);
      alert(`Success! Entire sheet/stream [${sheetToAssign}] and all incoming submissions are now automatically assigned to Consultant ${staffObj?.name || 'Staff'}.`);
      setIsSheetAssignOpen(false);
    } catch (err: any) {
      alert(`Failed to assign entire sheet: ${err.message || 'Error occurred'}`);
    } finally {
      setIsAssigningSheet(false);
    }
  };

  const handleStatusSelect = async (lead: Lead, status: LeadStatus) => {
    if (lead.status === status) return;
    try {
      await updateLeadStatus(lead.id, status);
    } catch (err: any) {
      alert(`Failed to update status: ${err.message || 'Error occurred'}`);
    }
  };

  const handleConvertLead = async (lead: Lead) => {
    if (lead.status === 'New') {
      alert('⚠️ Cannot convert "New" lead! Please update the lead status (e.g. Contacted, Qualified, or Interested) and write conversation notes first.');
      return;
    }
    if (!window.confirm(`Convert ${lead.name || 'this lead'} into an official Student client?`)) return;
    try {
      const newStudent = await convertLeadToStudent(lead.id);
      if (newStudent) {
        alert(`Successfully converted ${lead.name} to Student Client! Assigned referral code: ${newStudent.referralNumber}`);
      }
    } catch (err: any) {
      alert(`Failed to convert lead: ${err.message || 'Error occurred'}`);
    }
  };

  const handleDelete = async (id: string, name?: string) => {
    if (window.confirm(`Are you sure you want to delete lead for "${name || 'record'}"?`)) {
      try {
        await deleteRecord('lead', id);
      } catch (err: any) {
        alert(`Failed to delete: ${err.message}`);
      }
    }
  };


  const safeLeads = Array.isArray(leads) ? leads : [];

  // Helper to get normalized destination/sheet tab label for each lead
  const getLeadDestination = (item: Lead): string => {
    if (item.sheetName && item.sheetName.trim()) {
      return item.sheetName.trim();
    }
    if (item.country && item.country.trim()) {
      return item.country.trim();
    }
    const combined = `${item.campaignName || ''} ${item.formName || ''} ${item.interestedProgram || ''}`.toLowerCase();
    if (combined.includes('hungary')) return 'Hungary';
    if (combined.includes('france')) return 'France';
    if (combined.includes('germany')) return 'Germany';
    if (combined.includes('italy')) return 'Italy';
    if (combined.includes('uk')) return 'UK';
    if (combined.includes('usa')) return 'USA';
    if (combined.includes('canada')) return 'Canada';
    if (combined.includes('australia')) return 'Australia';
    return 'General / Meta';
  };

  // Discover all unique sheet / country destination tabs dynamically
  const dynamicTabs = React.useMemo(() => {
    const tabsSet = new Set<string>();
    safeLeads.forEach(l => {
      const dest = getLeadDestination(l);
      if (dest) tabsSet.add(dest);
    });
    // Ensure France and Hungary are top if present
    const sorted = Array.from(tabsSet).sort((a, b) => {
      if (a === 'France') return -1;
      if (b === 'France') return 1;
      if (a === 'Hungary') return -1;
      if (b === 'Hungary') return 1;
      return a.localeCompare(b);
    });
    return sorted;
  }, [safeLeads]);

  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [showAnalyticsGraph, setShowAnalyticsGraph] = useState(true);

  // Filter leads based on selected tab
  const displayedLeads = React.useMemo(() => {
    if (activeTab === 'ALL') return safeLeads;
    return safeLeads.filter(l => getLeadDestination(l).toLowerCase() === activeTab.toLowerCase());
  }, [safeLeads, activeTab]);

  // Consultant Sheet Assignment & Progress Analytics Computation
  const consultantSheetAnalytics = React.useMemo(() => {
    // Build a map of staff performance
    const staffMap = new Map<string, {
      staffId: string;
      staffName: string;
      referralNumber: string;
      designation: string;
      assignedSheets: string[];
      totalLeads: number;
      newLeads: number;
      inProgressLeads: number; // Contacted, Follow-up, Interested, Qualified, Application Started
      convertedLeads: number;
      lostLeads: number;
      completionRate: number;
    }>();

    // 1. Initialize for all consultants in staffList
    staffList.forEach((staff) => {
      // Find sheets assigned to this consultant in sheetAssignments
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
        designation: staff.designation || 'Consultant',
        assignedSheets,
        totalLeads: 0,
        newLeads: 0,
        inProgressLeads: 0,
        convertedLeads: 0,
        lostLeads: 0,
        completionRate: 0
      });
    });

    // 2. Aggregate from safeLeads
    safeLeads.forEach((lead) => {
      const staffId = lead.assignedStaffId;
      if (!staffId) return;

      let entry = staffMap.get(staffId);
      if (!entry) {
        // Staff might not be in staffList or assigned via sheet
        const staffObj = staffList.find(s => s.id === staffId);
        entry = {
          staffId,
          staffName: staffObj?.name || 'Assigned Consultant',
          referralNumber: staffObj?.referralNumber || '',
          designation: staffObj?.designation || 'Staff',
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

      // Add sheet to assignedSheets list if not already present
      const dest = getLeadDestination(lead);
      if (dest && !entry.assignedSheets.includes(dest)) {
        entry.assignedSheets.push(dest);
      }
    });

    // 3. Compute completion rate %
    const staffArray = Array.from(staffMap.values()).map(item => {
      const processed = item.convertedLeads + item.inProgressLeads + item.lostLeads;
      const rate = item.totalLeads > 0 ? Math.round((item.convertedLeads / item.totalLeads) * 100) : 0;
      return {
        ...item,
        processed,
        completionRate: rate
      };
    });

    // Sort by total leads or assigned sheets count
    return staffArray.sort((a, b) => b.totalLeads - a.totalLeads);
  }, [safeLeads, staffList, sheetAssignments]);

  // Chart data formatted for Recharts
  const chartData = React.useMemo(() => {
    return consultantSheetAnalytics.map(c => ({
      name: c.staffName.split(' ')[0] || c.staffName,
      fullName: c.staffName,
      sheets: c.assignedSheets.length > 0 ? c.assignedSheets.join(', ') : 'None',
      Converted: c.convertedLeads,
      'In Follow-up / Active': c.inProgressLeads,
      'New (Pending)': c.newLeads,
      Lost: c.lostLeads,
      Total: c.totalLeads,
      'Conversion Rate (%)': c.completionRate
    }));
  }, [consultantSheetAnalytics]);

  const columns: Column<Lead>[] = [
    {
      header: 'Student Info',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900 flex items-center gap-1.5">
            {item.name || 'Anonymous Student'}
            {item.platform && (
              <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                String(item.platform).toLowerCase().includes('ig') ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {String(item.platform).toUpperCase()}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">Date: {item.createdDate || 'N/A'}</div>
        </div>
      )
    },
    {
      header: 'Contact Details',
      accessor: (item) => (
        <div className="text-xs space-y-1">
          <div className="text-slate-800 font-medium truncate max-w-[160px]" title={item.email}>{item.email || '-'}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-600 font-mono font-medium">{item.phone || '-'}</span>
            {item.phone && <WhatsAppButton phone={item.phone} name={item.name} size="sm" />}
          </div>
        </div>
      )
    },
    {
      header: 'Qualification & CGPA',
      accessor: (item) => (
        <div className="text-xs">
          <div className="flex items-center gap-1 text-slate-800 font-semibold">
            <GraduationCap className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="capitalize">{item.qualification ? String(item.qualification).replace(/_/g, ' ') : 'Not specified'}</span>
          </div>
          <div className="text-slate-500 text-[11px]">
            Score: <span className="font-medium text-slate-700">{item.cgpaOrPercentage || 'N/A'}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Intake Planning',
      accessor: (item) => (
        <div className="text-xs">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Calendar className="w-3 h-3 shrink-0" />
            {item.intakePlanning ? String(item.intakePlanning).replace(/_/g, ' ') : 'France Intake 2027'}
          </span>
        </div>
      )
    },
    {
      header: 'Campaign & Source',
      accessor: (item) => (
        <div className="text-xs max-w-[160px]">
          <div className="font-medium text-slate-700 truncate" title={item.campaignName || 'Meta Lead Ad'}>
            {item.campaignName || 'France Intake'}
          </div>
          {item.inboxUrl ? (
            <a
              href={item.inboxUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 mt-0.5"
            >
              <ExternalLink className="w-3 h-3 shrink-0" /> Meta Inbox
            </a>
          ) : null}
        </div>
      )
    },
    {
      header: 'Status',
      accessor: (item) => {
        const currentStatus = item.status || 'New';

        const getStatusColor = (st: string) => {
          switch (st) {
            case 'New': return 'bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100';
            case 'Contacted': return 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100';
            case 'Follow-up': return 'bg-orange-50 text-orange-700 border-orange-300 hover:bg-orange-100';
            case 'Interested': return 'bg-indigo-50 text-indigo-700 border-indigo-300 hover:bg-indigo-100';
            case 'Qualified': return 'bg-purple-50 text-purple-700 border-purple-300 hover:bg-purple-100';
            case 'Application Started': return 'bg-cyan-50 text-cyan-700 border-cyan-300 hover:bg-cyan-100';
            case 'Converted': return 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100';
            case 'Lost': return 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100';
            default: return 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100';
          }
        };

        return (
          <div className="flex items-center gap-1.5">
            <select
              value={currentStatus}
              onChange={(e) => {
                const newStatus = e.target.value as LeadStatus;
                handleStatusSelect(item, newStatus);
              }}
              className={`text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none transition-all shadow-2xs ${getStatusColor(currentStatus)}`}
            >
              {leadStatuses.map((st) => (
                <option key={st} value={st} className="bg-white text-slate-800 font-normal">
                  {st}
                </option>
              ))}
            </select>
          </div>
        );
      }
    },
    {
      header: 'Notes',
      accessor: (item) => {
        const notesCount = Array.isArray(item.notes) ? item.notes.length : 0;
        return (
          <div className="flex items-center gap-1.5">
            {/* Notes Button */}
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
          </div>
        );
      }
    },
    {
      header: 'Actions',
      accessor: (item) => {
        const isConverted = item.status === 'Converted';
        const isNew = item.status === 'New';

        return (
          <div className="flex items-center gap-1.5">
            {!isConverted ? (
              <button
                onClick={() => handleConvertLead(item)}
                disabled={isNew}
                title={
                  isNew
                    ? 'Please update lead status and add discussion notes before converting'
                    : 'Convert to Official Student Client'
                }
                className={`px-2.5 py-1 text-xs font-semibold rounded-md shadow-xs flex items-center gap-1 transition-all ${
                  isNew
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-95'
                }`}
              >
                Convert to Student <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> Converted
              </span>
            )}

          <button
            onClick={() => setDetailModalLead(item)}
            title="View Full Form Data"
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
          >
            <Info className="w-4 h-4" />
          </button>

            <button
              onClick={() => handleDelete(item.id, item.name)}
              title="Delete Lead"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-xl p-5 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-6 h-6 text-emerald-400 shrink-0" />
              <h1 className="text-xl font-bold">Google Form & Meta Lead Stream</h1>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              All students submitting the live Google Form or Meta Ads stream directly to this dashboard in real-time.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={async () => {
                try {
                  setIsRefreshing(true);
                  // 1. Trigger the Google Apps Script Web App in background
                  const webAppUrl = 'https://script.google.com/macros/s/AKfycbxATPcyFLsptC2Snaprbqhpunm1AXTu5YMERnmx7a5ZvCE4f41-3nAwWH5FXMAEJqe9xg/exec';
                  fetch(webAppUrl, { method: 'GET', mode: 'no-cors' }).catch(() => {});
                  
                  // Wait 2.5 seconds for Google Sheet script to send rows to CRM Webhook
                  await new Promise(r => setTimeout(r, 2500));
                  
                  // 2. Refresh the CRM store data to load all fresh leads
                  await fetchInitialData();
                } catch (err: any) {
                  console.error('Sync error:', err);
                } finally {
                  setIsRefreshing(false);
                }
              }}
              disabled={isRefreshing}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              title="Trigger Google Sheets Script & Sync All Leads into CRM"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Syncing Google Sheets...' : 'Sync All Leads'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Total Leads</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{safeLeads.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">Live submissions</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Ready to Apply Now</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {safeLeads.filter((l) => String(l.intakePlanning || '').includes('ready_to_apply')).length}
          </div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">Hot prospects</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Assigned to Staff</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">
            {safeLeads.filter((l) => Boolean(l.assignedStaffId)).length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Under active counseling</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Converted Clients</div>
          <div className="text-2xl font-bold text-purple-600 mt-1">
            {safeLeads.filter((l) => l.status === 'Converted').length}
          </div>
          <div className="text-[11px] text-purple-600 mt-1 font-medium">Official applications</div>
        </div>
      </div>

      {/* Consultant Sheet Assignment & Progress Analytics Graph Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Header bar with toggle */}
        <div className="p-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 border border-indigo-400/30 rounded-lg">
              <BarChart3 className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-wide">
                  Consultant Sheet Assignments & Progress Analytics
                </h2>
                <span className="px-2 py-0.5 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold rounded-full">
                  Live Stream Tracking
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Consultant sheet allocations, active pipeline progress, status distribution, and completion rates.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowAnalyticsGraph(prev => !prev)}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5 text-indigo-300" />
              <span>{showAnalyticsGraph ? 'Hide Graph' : 'Show Graph'}</span>
              {showAnalyticsGraph ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {showAnalyticsGraph && (
          <div className="p-4 sm:p-5 space-y-5">
            {/* Summary Quick Cards per Consultant */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {consultantSheetAnalytics.map((c) => (
                <div
                  key={c.staffId}
                  className="bg-slate-50 hover:bg-indigo-50/40 p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-slate-200">
                      <div>
                        <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{c.staffName}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          Ref: {c.referralNumber || 'N/A'} • {c.designation}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        c.completionRate >= 20 ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-slate-100 text-slate-700 border-slate-300'
                      }`}>
                        {c.completionRate}% Done
                      </span>
                    </div>

                    {/* Assigned Sheet Tags */}
                    <div className="mt-2.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Assigned Sheets & Streams:
                      </span>
                      {c.assignedSheets.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {c.assignedSheets.map((sh, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-blue-100/80 text-blue-800 text-[10px] font-semibold rounded-md border border-blue-200 flex items-center gap-1"
                            >
                              <Layers className="w-2.5 h-2.5 text-blue-600" />
                              {sh}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No specific sheet auto-assigned yet</span>
                      )}
                    </div>
                  </div>

                  {/* Micro Progress Bar & Status Pill Breakdown */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-200/80">
                    <div className="flex justify-between items-center text-[10px] text-slate-600 font-medium">
                      <span>Total: <strong className="text-slate-900 font-bold">{c.totalLeads}</strong></span>
                      <span className="text-emerald-700 font-bold">{c.convertedLeads} Converted</span>
                      <span className="text-amber-700 font-bold">{c.inProgressLeads} Active</span>
                      <span className="text-blue-700 font-bold">{c.newLeads} New</span>
                    </div>

                    {/* Stacked Progress Bar */}
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-500 h-full transition-all"
                        style={{ width: `${c.totalLeads > 0 ? (c.convertedLeads / c.totalLeads) * 100 : 0}%` }}
                        title={`Converted: ${c.convertedLeads}`}
                      />
                      <div
                        className="bg-amber-400 h-full transition-all"
                        style={{ width: `${c.totalLeads > 0 ? (c.inProgressLeads / c.totalLeads) * 100 : 0}%` }}
                        title={`In Follow-up / Active: ${c.inProgressLeads}`}
                      />
                      <div
                        className="bg-blue-400 h-full transition-all"
                        style={{ width: `${c.totalLeads > 0 ? (c.newLeads / c.totalLeads) * 100 : 0}%` }}
                        title={`New Pending: ${c.newLeads}`}
                      />
                      <div
                        className="bg-rose-400 h-full transition-all"
                        style={{ width: `${c.totalLeads > 0 ? (c.lostLeads / c.totalLeads) * 100 : 0}%` }}
                        title={`Lost: ${c.lostLeads}`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Main Interactive Recharts Bar Chart */}
            <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-2 border-b border-slate-200 gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-indigo-600" />
                    <span>Consultant Workload & Lead Processing Performance</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Comparing total assigned leads, active follow-ups, and student conversions across consultants.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1 text-slate-700">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-sm inline-block" /> Converted Client
                  </span>
                  <span className="flex items-center gap-1 text-slate-700">
                    <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm inline-block" /> Follow-up / Qualified
                  </span>
                  <span className="flex items-center gap-1 text-slate-700">
                    <span className="w-2.5 h-2.5 bg-blue-500 rounded-sm inline-block" /> New Pending
                  </span>
                  <span className="flex items-center gap-1 text-slate-700">
                    <span className="w-2.5 h-2.5 bg-rose-400 rounded-sm inline-block" /> Lost
                  </span>
                </div>
              </div>

              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#F8FAFC',
                        fontSize: '11px',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                      }}
                      formatter={(val: any, name: any) => [`${val} Leads`, name]}
                      labelFormatter={(label: any, payload: any) => {
                        const item = payload?.[0]?.payload;
                        return item ? `${item.fullName} (Assigned Sheets: ${item.sheets})` : label;
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      height={36}
                      wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
                    />
                    <Bar
                      dataKey="Converted"
                      fill="#10B981"
                      name="Converted (Completed)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="In Follow-up / Active"
                      fill="#F59E0B"
                      name="Follow-up / Active"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="New (Pending)"
                      fill="#3B82F6"
                      name="New (Pending Touch)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="Lost"
                      fill="#F43F5E"
                      name="Lost"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Clean Stream & Sheet Dropdown Selector */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Select Sheet / Stream:</span>
          </label>

          <div className="relative flex-1 sm:w-72">
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value)}
              className="w-full text-xs font-semibold rounded-lg pl-3 pr-8 py-2 border border-slate-300 bg-slate-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden transition-all cursor-pointer shadow-2xs text-slate-900"
            >
              <option value="ALL">
                🌐 All Sheets & Streams ({safeLeads.length} leads)
              </option>
              {dynamicTabs.map((tab) => {
                const count = safeLeads.filter(l => getLeadDestination(l).toLowerCase() === tab.toLowerCase()).length;
                return (
                  <option key={tab} value={tab}>
                    📑 {tab} ({count} leads)
                  </option>
                );
              })}
            </select>
          </div>

          <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Viewing: {activeTab === 'ALL' ? 'All Leads' : activeTab} ({displayedLeads.length})
          </span>
        </div>

        {/* Action Button: Assign Entire Active Tab/Sheet to a Consultant */}
        {activeTab !== 'ALL' && (
          <div className="shrink-0 flex items-center gap-2 pr-1">
            {(() => {
              const currentAssign = (sheetAssignments || []).find(
                (sa: any) => String(sa.sheetName).toLowerCase() === activeTab.toLowerCase()
              );
              return (
                <div className="flex items-center gap-2">
                  {currentAssign ? (
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] font-medium text-emerald-800">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      Auto-Assigned: <strong className="font-semibold">{currentAssign.assignedStaffName || 'Consultant'}</strong> ({currentAssign.assignedReferralNumber})
                    </span>
                  ) : null}
                  <Button
                    size="sm"
                    variant="primary"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs py-1.5 px-3 flex items-center gap-1.5 shadow-xs"
                    onClick={() => {
                      setSheetToAssign(activeTab);
                      setIsSheetAssignOpen(true);
                    }}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Assign Entire {activeTab} Sheet</span>
                  </Button>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Main Table using standard DataTable */}
      <DataTable
        columns={columns}
        data={displayedLeads}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name || ''} ${item.email || ''} ${item.phone || ''} ${item.qualification || ''}`}
        searchPlaceholder="Search form leads by name, email, qualification..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: leadStatuses.map((s) => ({ label: s, value: s }))
          }
        ]}
      />

      {/* Modal: Assign Staff */}
      <Modal isOpen={isAssignOpen} onClose={() => setIsAssignOpen(false)} title={`Assign Lead: ${selectedLead?.name || 'Lead'}`}>
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Education Consultant / Staff Member:
            </label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-hidden"
              required
            >
              {staffList.map((staff) => (
                <option key={staff.id} value={staff.id}>
                  {staff.name} — ({staff.designation} | Ref: {staff.referralNumber})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button variant="outline" type="button" onClick={() => setIsAssignOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Assign Staff Member
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Assign Entire Sheet / Stream to Consultant */}
      <Modal
        isOpen={isSheetAssignOpen}
        onClose={() => setIsSheetAssignOpen(false)}
        title={`Assign Entire [${sheetToAssign}] Stream to Consultant`}
      >
        <form onSubmit={handleAssignEntireSheetSubmit} className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg text-xs text-blue-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-blue-800">
              <Sparkles className="w-4 h-4 text-blue-600" />
              Automated Sheet Stream Forwarding
            </div>
            <p>
              Assigning this sheet will immediately route <strong>all existing leads</strong> in the <strong>{sheetToAssign}</strong> tab to the selected consultant.
            </p>
            <p className="text-blue-700">
              ⚡ <strong>Incoming Lead Automation:</strong> Any future submission arriving into the Google Sheet or Meta Campaign for <strong>{sheetToAssign}</strong> will automatically be assigned to this Consultant with real-time notifications.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Education Consultant:
            </label>
            <select
              value={sheetAssignStaffId}
              onChange={(e) => setSheetAssignStaffId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-hidden font-medium"
              required
            >
              {staffList.map((staff) => (
                <option key={staff.id} value={staff.id}>
                  {staff.name} — ({staff.designation} | Ref: {staff.referralNumber} | {staff.city || staff.office || 'Office'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button
              variant="outline"
              type="button"
              onClick={() => setIsSheetAssignOpen(false)}
              disabled={isAssigningSheet}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={isAssigningSheet}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {isAssigningSheet ? 'Assigning Sheet...' : `Confirm & Assign All [${sheetToAssign}] Leads`}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: View Full Lead Details */}
      <Modal
        isOpen={Boolean(detailModalLead)}
        onClose={() => setDetailModalLead(null)}
        title="Student Google Form Submission Details"
      >
        {detailModalLead && (
          <div className="space-y-4 text-xs">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 block">Student Name:</span>
                  <span className="font-bold text-slate-800 text-sm">{detailModalLead.name || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Phone:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-semibold text-slate-800 font-mono">{detailModalLead.phone || 'N/A'}</span>
                    {detailModalLead.phone && (
                      <WhatsAppButton phone={detailModalLead.phone} name={detailModalLead.name} size="sm" variant="full" />
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block">Email:</span>
                  <span className="font-semibold text-slate-800">{detailModalLead.email || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Submission Date:</span>
                  <span className="font-semibold text-slate-800">{detailModalLead.createdDate || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-3 space-y-2">
              <h4 className="font-bold text-slate-900 border-b pb-1">Academic & Target Intake</h4>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 block">Highest Qualification:</span>
                  <span className="font-semibold text-indigo-700 capitalize">
                    {detailModalLead.qualification ? String(detailModalLead.qualification).replace(/_/g, ' ') : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">CGPA / Percentage:</span>
                  <span className="font-semibold text-slate-800">{detailModalLead.cgpaOrPercentage || 'N/A'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Planning To Start:</span>
                  <span className="font-semibold text-emerald-700 capitalize">
                    {detailModalLead.intakePlanning ? String(detailModalLead.intakePlanning).replace(/_/g, ' ') : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-3 space-y-1.5">
              <h4 className="font-bold text-slate-900 border-b pb-1">Campaign & Meta Tracking</h4>
              <div className="text-[11px] text-slate-600">
                <div><strong>Campaign:</strong> {detailModalLead.campaignName || 'N/A'}</div>
                <div><strong>Platform:</strong> {detailModalLead.platform || 'N/A'}</div>
                {detailModalLead.metaLeadId && <div><strong>Meta Lead ID:</strong> {detailModalLead.metaLeadId}</div>}
              </div>
              {detailModalLead.inboxUrl && (
                <div className="pt-2">
                  <a
                    href={detailModalLead.inboxUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                  >
                    Open Facebook / Instagram Lead Thread <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            {/* Notes & Activity History */}
            <div className="border border-slate-200 rounded-lg p-3 space-y-2">
              <h4 className="font-bold text-slate-900 border-b pb-1 flex items-center justify-between">
                <span>Discussion & Status Notes History</span>
                <span className="text-[11px] font-normal text-slate-500">
                  {detailModalLead.notes ? detailModalLead.notes.length : 0} logs
                </span>
              </h4>

              {detailModalLead.notes && detailModalLead.notes.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {detailModalLead.notes.slice().reverse().map((noteItem, idx) => (
                    <div key={idx} className="bg-slate-50 p-2 rounded border border-slate-200">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                        <span className="font-bold text-slate-700">{noteItem.authorName || 'Counselor'}</span>
                        <span className="text-[10px] text-slate-400">
                          {noteItem.createdAt ? new Date(noteItem.createdAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <p className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap">{noteItem.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400 italic text-[11px]">No notes logged yet. Notes are automatically saved every time status changes.</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" onClick={() => setDetailModalLead(null)}>
                Close
              </Button>
              {detailModalLead.status !== 'Converted' && (
                <Button
                  variant="primary"
                  disabled={detailModalLead.status === 'New'}
                  onClick={() => {
                    handleConvertLead(detailModalLead);
                    setDetailModalLead(null);
                  }}
                  className={detailModalLead.status === 'New' ? 'opacity-50 cursor-not-allowed' : ''}
                >
                  Convert to Client
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>



      {/* Dedicated Lead Notes Modal */}
      {(() => {
        const currentNotesLead = notesModalLead
          ? (safeLeads.find(l => l.id === notesModalLead.id) || notesModalLead)
          : null;

        return (
          <LeadNotesModal
            isOpen={!!currentNotesLead}
            onClose={() => setNotesModalLead(null)}
            lead={currentNotesLead}
            onAddNote={async (leadId, noteText) => {
              await addLeadNote(leadId, noteText);
            }}
          />
        );
      })()}
    </div>
  );
};
