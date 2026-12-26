import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PlusCircle, UserCheck, ArrowRight, Trash2 } from 'lucide-react';
import { WhatsAppButton } from '../../components/ui/WhatsAppButton';
import type { Lead, LeadStatus, LeadSource } from '../../types';

export const AdminLeads: React.FC = () => {
  const { leads, staffList, addLead, updateLeadStatus, assignLeadToStaff, convertLeadToStudent, deleteRecord } = useAppStore();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState(staffList[0]?.id || '');

  // New Lead form state
  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'United Kingdom',
    interestedUniversity: 'University of Oxford',
    interestedProgram: 'MSc Computer Science',
    source: 'Website' as LeadSource,
    assignedStaffId: staffList[0]?.id || ''
  });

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

  const leadSources: LeadSource[] = [
    'Website',
    'Referral',
    'Facebook',
    'Instagram',
    'WhatsApp',
    'Walk-in',
    'Advertisement',
    'Education Expo',
    'Other'
  ];

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addLead({
        ...newLeadForm,
        status: 'New'
      });
      setIsAddOpen(false);
      setNewLeadForm({
        name: '',
        email: '',
        phone: '',
        country: 'United Kingdom',
        interestedUniversity: 'University of Oxford',
        interestedProgram: 'MSc Computer Science',
        source: 'Website',
        assignedStaffId: staffList[0]?.id || ''
      });
    } catch (err: any) {
      alert(`Failed to create lead: ${err.message || 'Error occurred'}`);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLead) {
      await assignLeadToStaff(selectedLead.id, selectedStaffId);
      setIsAssignOpen(false);
    }
  };

  const handleConvertLead = async (lead: Lead) => {
    try {
      const newStudent = await convertLeadToStudent(lead.id);
      if (newStudent) {
        alert(`Successfully converted ${lead.name} to Student! Assigned referral number: ${newStudent.referralNumber}`);
      }
    } catch (err: any) {
      alert(`Failed to convert lead: ${err.message || 'Error occurred'}`);
    }
  };

  const columns: Column<Lead>[] = [
    {
      header: 'Lead Name',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900">{item.name}</div>
          <div className="text-[11px] text-slate-400">Created: {item.createdDate}</div>
        </div>
      )
    },
    {
      header: 'Contact Info',
      accessor: (item) => (
        <div className="text-xs space-y-1">
          <div className="text-slate-800 font-medium">{item.email}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-500 font-mono">{item.phone}</span>
            {item.phone && <WhatsAppButton phone={item.phone} name={item.name} size="sm" />}
          </div>
        </div>
      )
    },
    {
      header: 'Country',
      accessor: 'country'
    },
    {
      header: 'Interested University',
      accessor: (item) => (
        <div>
          <div className="font-medium text-slate-800">{item.interestedUniversity}</div>
          <div className="text-[11px] text-slate-500">{item.interestedProgram}</div>
        </div>
      )
    },
    {
      header: 'Source',
      accessor: (item) => <span className="px-2 py-0.5 bg-slate-100 rounded text-xs text-slate-700 font-medium">{item.source}</span>
    },
    {
      header: 'Assigned Staff',
      accessor: (item) => {
        const staff = staffList.find(s => s.id === item.assignedStaffId);
        return staff ? (
          <div>
            <div className="font-medium text-slate-800">{staff.name}</div>
            <div className="text-[10px] text-blue-600 font-mono">REF: {staff.referralNumber}</div>
          </div>
        ) : (
          <span className="text-slate-400 text-xs italic">Unassigned</span>
        );
      }
    },
    {
      header: 'Status',
      accessor: (item) => (
        <select
          value={item.status}
          onChange={e => updateLeadStatus(item.id, e.target.value as LeadStatus)}
          className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-semibold focus:outline-none"
        >
          {leadStatuses.map(st => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
      )
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setSelectedLead(item);
              setSelectedStaffId(item.assignedStaffId || staffList[0]?.id || '');
              setIsAssignOpen(true);
            }}
            className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-blue-600"
            title="Assign Staff"
          >
            <UserCheck className="w-4 h-4" />
          </button>
          {item.status !== 'Converted' && (
            <button
              onClick={() => handleConvertLead(item)}
              className="px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-semibold hover:bg-emerald-700 flex items-center gap-1"
            >
              Convert <ArrowRight className="w-3 h-3" />
            </button>
          )}
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to delete this lead?')) {
                deleteRecord('lead', item.id);
              }
            }}
            className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-rose-600"
            title="Delete Lead"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  const safeLeads = Array.isArray(leads) ? leads : [];

  // General Leads: Only leads coming from Website form submission or manual CRM entry
  // Exclude Google Sheet / Meta Lead Stream leads (which belong to /admin/google-forms)
  const websiteGeneralLeads = React.useMemo(() => {
    return safeLeads.filter(lead => {
      // If it has a Google Sheet tab or Meta Lead ID or formName/campaign from stream, it belongs to Google Form Leads
      if (lead.sheetName && lead.sheetName.trim()) return false;
      if (lead.metaLeadId && lead.metaLeadId.trim()) return false;
      const combined = `${lead.campaignName || ''} ${lead.formName || ''}`.toLowerCase();
      if (combined.includes('lead ad') || combined.includes('intake') || combined.includes('stream')) return false;

      // Only show leads with source 'Website', 'Walk-in', 'Referral', or direct manual entry
      const source = (lead.source || '').toUpperCase();
      if (['FACEBOOK', 'INSTAGRAM'].includes(source) && (lead.platform || lead.campaignName)) {
        return false;
      }
      return true;
    });
  }, [safeLeads]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">General Website Leads</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {websiteGeneralLeads.length} Direct Leads
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Displays direct website submissions and manual inquiries. To manage Google Forms and Meta Sheet streams, navigate to the{' '}
            <a href="/admin/google-forms" className="text-blue-600 font-semibold hover:underline">
              Google Form Leads
            </a>{' '}
            tab.
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} icon={<PlusCircle className="w-4 h-4" />}>
          Add New Lead
        </Button>
      </div>

      {/* Leads Table */}
      <DataTable
        columns={columns}
        data={websiteGeneralLeads}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name} ${item.email} ${item.phone} ${item.interestedUniversity}`}
        searchPlaceholder="Search website leads by name, email, university..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: leadStatuses.map(s => ({ label: s, value: s }))
          },
          {
            key: 'source',
            label: 'Source',
            options: leadSources.map(s => ({ label: s, value: s }))
          }
        ]}
      />

      {/* MODAL: Add Lead */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add New Lead">
        <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Lead Name *</label>
            <input
              type="text"
              value={newLeadForm.name}
              onChange={e => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                value={newLeadForm.email}
                onChange={e => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
              <input
                type="text"
                value={newLeadForm.phone}
                onChange={e => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lead Source</label>
              <select
                value={newLeadForm.source}
                onChange={e => setNewLeadForm({ ...newLeadForm, source: e.target.value as LeadSource })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {leadSources.map(src => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assign Consultant</label>
              <select
                value={newLeadForm.assignedStaffId}
                onChange={e => setNewLeadForm({ ...newLeadForm, assignedStaffId: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {staffList.map(st => (
                  <option key={st.id} value={st.id}>{st.name} ({st.referralNumber})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={newLeadForm.country}
                onChange={e => setNewLeadForm({ ...newLeadForm, country: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Interested University</label>
              <input
                type="text"
                value={newLeadForm.interestedUniversity}
                onChange={e => setNewLeadForm({ ...newLeadForm, interestedUniversity: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Create Lead</Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Assign Staff */}
      {selectedLead && (
        <Modal isOpen={isAssignOpen} onClose={() => setIsAssignOpen(false)} title={`Assign Staff to Lead: ${selectedLead.name}`}>
          <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Staff Consultant *</label>
              <select
                value={selectedStaffId}
                onChange={e => setSelectedStaffId(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {staffList.map(st => (
                  <option key={st.id} value={st.id}>{st.name} - REF: {st.referralNumber} ({st.office})</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsAssignOpen(false)}>Cancel</Button>
              <Button type="submit">Assign Lead</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
