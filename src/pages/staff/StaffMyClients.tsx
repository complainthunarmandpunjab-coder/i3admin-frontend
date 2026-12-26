import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Eye, Edit, Plus, UserPlus, StickyNote, FileCheck2 } from 'lucide-react';
import { PrepareConsentModal } from '../../components/ui/PrepareConsentModal';
import type { Student } from '../../types';

export const StaffMyClients: React.FC = () => {
  const { currentUser, role, students, addStudent, updateStudent, staffList } = useAppStore();
  const isAgent = role === 'agent' || currentUser?.role?.toLowerCase() === 'agent' || (currentUser as any)?.designation?.toLowerCase().includes('agent');

  const matchedStaff = staffList.find(s =>
    (currentUser?.email && s.email?.toLowerCase() === currentUser.email?.toLowerCase()) ||
    (currentUser?.id && (s.id === currentUser.id || (s as any).userId === currentUser.id)) ||
    (currentUser?.name && s.name?.toLowerCase() === currentUser.name?.toLowerCase())
  );

  const staffReferral = currentUser?.referralNumber || matchedStaff?.referralNumber || (currentUser as any)?.referralCode || '';
  const staffId = matchedStaff?.id || currentUser?.id || '';
  const staffUser = (matchedStaff || currentUser) as any;

  // Clients belonging specifically to this consultant or agent
  const normalizedRef = staffReferral?.toUpperCase();
  const myClients = students.filter(s => {
    const sAssignedId = (s as any).assignedStaffId?._id || s.assignedStaffId;
    return (
      (normalizedRef && s.referralNumber?.toUpperCase() === normalizedRef) ||
      (staffId && sAssignedId === staffId) ||
      (currentUser?.id && sAssignedId === currentUser.id) ||
      (isAgent && (s.referralNumber?.toUpperCase().startsWith('I3AGT') || !sAssignedId))
    );
  });

  // Selected client for Details View Modal
  const [selectedClient, setSelectedClient] = useState<Student | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [consentStudent, setConsentStudent] = useState<Student | null>(null);
  const [noteContent, setNoteContent] = useState('');

  // Add Client state
  const [newClientForm, setNewClientForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: 'United Kingdom',
    preferredUniversity: 'University of Oxford',
    visaType: 'Tier 4 General Student'
  });

  const handleAddClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addStudent({
        ...newClientForm,
        referralNumber: staffReferral,
        assignedStaffId: staffUser.id
      });
      setIsAddOpen(false);
      setNewClientForm({
        name: '',
        email: '',
        phone: '',
        country: 'United Kingdom',
        preferredUniversity: 'University of Oxford',
        visaType: 'Tier 4 General Student'
      });
    } catch (err: any) {
      alert(`Failed to add client: ${err.message || 'Error occurred'}`);
    }
  };

  // Form states
  const [formData, setFormData] = useState<Partial<Student>>({});

  const handleOpenDetails = (client: Student) => {
    setSelectedClient(client);
    setIsDetailsOpen(true);
  };

  const handleOpenEdit = (client: Student) => {
    setSelectedClient(client);
    setFormData(client);
    setIsEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedClient) {
      try {
        await updateStudent(selectedClient.id, formData);
        setIsEditOpen(false);
      } catch (err: any) {
        alert(`Failed to update client: ${err?.message || 'Error occurred'}`);
      }
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !noteContent.trim()) return;

    const existingNotes = selectedClient.notes || [];
    const newNote = {
      id: `n-${Date.now()}`,
      authorName: staffUser?.name || 'Consultant',
      content: noteContent,
      createdAt: new Date().toISOString().split('T')[0]
    };

    updateStudent(selectedClient.id, {
      notes: [newNote, ...existingNotes]
    });

    setNoteContent('');
  };

  const columns: Column<Student>[] = [
    {
      header: 'Client Name',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900">{item.name}</div>
          <div className="text-[11px] text-slate-400 font-mono">Reg: {item.registeredDate}</div>
        </div>
      )
    },
    {
      header: 'Contact Info',
      accessor: (item) => (
        <div className="text-xs">
          <div className="text-slate-800 font-medium">{item.email}</div>
          <div className="text-slate-500">{item.phone}</div>
        </div>
      )
    },
    {
      header: 'Country',
      accessor: 'country'
    },
    {
      header: 'Preferred University',
      accessor: (item) => <span className="font-medium text-slate-800">{item.preferredUniversity}</span>
    },
    {
      header: 'Visa Type',
      accessor: 'visaType'
    },
    {
      header: 'Application ID',
      accessor: (item) => (
        item.applicationId ? (
          <span className="font-mono text-xs font-semibold text-blue-600">{item.applicationId}</span>
        ) : (
          <span className="text-slate-400 text-xs italic">Not Created</span>
        )
      )
    },
    {
      header: 'Status',
      accessor: (item) => <StatusBadge status={item.applicationStatus || 'Draft'} />
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleOpenDetails(item)}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-blue-600 transition-colors"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleOpenEdit(item)}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-amber-600 transition-colors"
            title="Edit Client"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => setConsentStudent(item)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
              item.approvalStatus === 'PENDING_APPROVAL' || item.consentStatus === 'NOT_PREPARED'
                ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-300'
                : item.consentStatus === 'AGREED'
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
            }`}
            title="Prepare I3 Consultancy Consent Form & Approve Student"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>
              {item.approvalStatus === 'PENDING_APPROVAL'
                ? 'Approve & Consent'
                : item.consentStatus === 'AGREED'
                ? 'Agreed ✓'
                : 'Consent Form'}
            </span>
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">My Referral Clients</h1>
            <ReferralBadge code={staffReferral} />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Displaying only clients connected to your unique referral code ({staffReferral}).
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} icon={<UserPlus className="w-4 h-4" />}>
          Add New Client
        </Button>
      </div>

      {/* Main Client Data Table */}
      <DataTable
        columns={columns}
        data={myClients}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name} ${item.email} ${item.phone} ${item.preferredUniversity}`}
        searchPlaceholder="Search client by name, email, phone or university..."
        filters={[
          {
            key: 'applicationStatus',
            label: 'Status',
            options: [
              { label: 'Submitted', value: 'Submitted' },
              { label: 'Under Review', value: 'Under Review' },
              { label: 'Conditional Offer', value: 'Conditional Offer' },
              { label: 'Visa Processing', value: 'Visa Processing' },
              { label: 'Visa Approved', value: 'Visa Approved' }
            ]
          },
          {
            key: 'country',
            label: 'Country',
            options: [
              { label: 'United Kingdom', value: 'United Kingdom' },
              { label: 'Australia', value: 'Australia' },
              { label: 'Canada', value: 'Canada' },
              { label: 'Germany', value: 'Germany' },
              { label: 'USA', value: 'USA' }
            ]
          }
        ]}
      />

      {/* MODAL: Client Detailed View */}
      {selectedClient && (
        <Modal
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          title={`Client Overview: ${selectedClient.name}`}
          subtitle={`Referral Code: ${selectedClient.referralNumber} | Registered: ${selectedClient.registeredDate}`}
          maxWidth="4xl"
        >
          <div className="space-y-6">
            {/* Header Profile Summary */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selectedClient.name}</h2>
                <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                  <span>{selectedClient.email}</span>
                  <span>•</span>
                  <span>{selectedClient.phone}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedClient.applicationStatus || 'Draft'} />
                <span className="font-mono text-xs px-2.5 py-1 bg-white border rounded font-semibold text-blue-600">
                  {selectedClient.applicationId || 'No App ID'}
                </span>
              </div>
            </div>

            {/* Information Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
                <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">1. Personal & Contact Info</h3>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div><span className="font-medium text-slate-400">Assigned Staff:</span> Consultant {staffUser?.name}</div>
                  <div><span className="font-medium text-slate-400">Phone:</span> {selectedClient.phone}</div>
                  <div><span className="font-medium text-slate-400">Email:</span> {selectedClient.email}</div>
                </div>
              </div>

              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
                <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">2. Passport Information</h3>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div><span className="font-medium text-slate-400">Passport Number:</span> {selectedClient.passport?.passportNumber || 'PK-8891029'}</div>
                  <div><span className="font-medium text-slate-400">Issue Country:</span> {selectedClient.passport?.issueCountry || 'Pakistan'}</div>
                  <div><span className="font-medium text-slate-400">Expiry Date:</span> {selectedClient.passport?.expiryDate || '2030-10-15'}</div>
                </div>
              </div>

              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
                <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">3. Academic Information</h3>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div><span className="font-medium text-slate-400">Qualification:</span> {selectedClient.academic?.highestQualification || 'BS Computer Science'}</div>
                  <div><span className="font-medium text-slate-400">GPA / %:</span> {selectedClient.academic?.gpaOrPercentage || '3.5 CGPA'}</div>
                  <div><span className="font-medium text-slate-400">English Test:</span> {selectedClient.academic?.englishTestName || 'IELTS (7.5)'}</div>
                </div>
              </div>

              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
                <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">4. Preferred Study & Visa</h3>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div><span className="font-medium text-slate-400">Visa Category:</span> {selectedClient.visaType}</div>
                </div>
              </div>
            </div>

            {/* Notes Section */}
            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-blue-600" /> Client Notes & Activity Timeline
              </h3>

              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a quick note regarding this client..."
                  value={noteContent}
                  onChange={e => setNoteContent(e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                />
                <Button type="submit" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>Add Note</Button>
              </form>

              <div className="space-y-2 max-h-40 overflow-y-auto pt-1">
                {selectedClient.notes && selectedClient.notes.length > 0 ? (
                  selectedClient.notes.map(note => (
                    <div key={note.id} className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-xs">
                      <div className="flex items-center justify-between text-slate-500 text-[10px] mb-1">
                        <span className="font-semibold text-slate-700">{note.authorName}</span>
                        <span>{note.createdAt}</span>
                      </div>
                      <p className="text-slate-700">{note.content}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">No notes added yet.</p>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: Edit Client */}
      {selectedClient && (
        <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title={`Edit Client: ${selectedClient.name}`}>
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Client Name</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={formData.phone || ''}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Country (Custom)</label>
                <input
                  type="text"
                  list="staff-edit-country-options"
                  value={formData.country || ''}
                  onChange={e => setFormData({ ...formData, country: e.target.value })}
                  placeholder="Type or select any country..."
                  className="w-full px-3 py-2 border rounded-lg"
                />
                <datalist id="staff-edit-country-options">
                  <option value="United Kingdom" />
                  <option value="United States" />
                  <option value="Canada" />
                  <option value="Australia" />
                  <option value="Germany" />
                  <option value="France" />
                  <option value="Ireland" />
                  <option value="Italy" />
                  <option value="Hungary" />
                  <option value="New Zealand" />
                  <option value="Malaysia" />
                  <option value="Cyprus" />
                </datalist>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Preferred University</label>
                <input
                  type="text"
                  value={formData.preferredUniversity || ''}
                  onChange={e => setFormData({ ...formData, preferredUniversity: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Visa Type</label>
                <input
                  type="text"
                  value={formData.visaType || ''}
                  onChange={e => setFormData({ ...formData, visaType: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </Modal>
      )}
      {/* MODAL: Add Client */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add New Client to Referral">
        <form onSubmit={handleAddClientSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Student Name *</label>
            <input
              type="text"
              value={newClientForm.name}
              onChange={e => setNewClientForm({ ...newClientForm, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                value={newClientForm.email}
                onChange={e => setNewClientForm({ ...newClientForm, email: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                value={newClientForm.phone}
                onChange={e => setNewClientForm({ ...newClientForm, phone: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={newClientForm.country}
                onChange={e => setNewClientForm({ ...newClientForm, country: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Preferred University</label>
              <input
                type="text"
                value={newClientForm.preferredUniversity}
                onChange={e => setNewClientForm({ ...newClientForm, preferredUniversity: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
          <div className="p-3 bg-blue-50 border border-blue-200 rounded text-blue-800">
            Will automatically assign Referral Code: <strong>{staffReferral}</strong>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Add Client</Button>
          </div>
        </form>
      </Modal>

      <PrepareConsentModal
        student={consentStudent}
        isOpen={!!consentStudent}
        onClose={() => setConsentStudent(null)}
      />
    </div>
  );
};
