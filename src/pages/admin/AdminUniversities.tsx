import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PlusCircle, Globe, Trash2 } from 'lucide-react';
import type { University } from '../../types';
import { COUNTRIES } from '../../constants/countries';

export const AdminUniversities: React.FC = () => {
  const { universities, addUniversity, toggleUniversityStatus, deleteRecord, currentUser } = useAppStore();

  // Can Add/Edit: Admin, Consultant (Staff), Processor
  const canManage = currentUser?.role === 'admin' || currentUser?.role === 'staff' || currentUser?.role === 'processor';

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newUniForm, setNewUniForm] = useState({
    name: '',
    country: 'Australia',
    city: '',
    campus: 'Main Campus',
    website: 'https://',
    logo: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&q=80&w=150',
    ranking: 50,
    description: '',
    intake: 'September / January',
    applicationFee: '£75',
    tuitionFee: '£22,000 / Year',
    requirements: ['IELTS 6.5', '3.0 CGPA'],
    processingTime: '3-4 Weeks'
  });

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addUniversity({
        ...newUniForm,
        status: 'active',
        programs: []
      });
      setIsAddOpen(false);
      setNewUniForm({
        name: '',
        country: 'Australia',
        city: '',
        campus: 'Main Campus',
        website: 'https://',
        logo: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&q=80&w=150',
        ranking: 50,
        description: '',
        intake: 'September / January',
        applicationFee: '£75',
        tuitionFee: '£22,000 / Year',
        requirements: ['IELTS 6.5', '3.0 CGPA'],
        processingTime: '3-4 Weeks'
      });
    } catch (err: any) {
      alert(`Failed to create university: ${err.message || 'Error occurred'}`);
    }
  };

  const columns: Column<University>[] = [
    {
      header: 'University',
      accessor: (item) => (
        <div className="flex items-center gap-3">
          <img src={item.logo} alt={item.name} className="w-9 h-9 rounded-lg object-cover border border-slate-200" />
          <div>
            <div className="font-bold text-slate-900">{item.name}</div>
            <div className="text-[11px] text-slate-500">{item.city}, {item.country}</div>
          </div>
        </div>
      )
    },
    {
      header: 'Ranking',
      accessor: (item) => <span className="font-semibold text-xs text-blue-600">#{item.ranking || 'N/A'} Global</span>
    },
    {
      header: 'Tuition Fee',
      accessor: 'tuitionFee'
    },
    {
      header: 'App Fee',
      accessor: 'applicationFee'
    },
    {
      header: 'Intake',
      accessor: 'intake'
    },
    {
      header: 'Processing Time',
      accessor: 'processingTime'
    },
    {
      header: 'Status',
      accessor: (item) => (
        canManage ? (
          <button onClick={() => toggleUniversityStatus(item.id)} title="Click to toggle status">
            <StatusBadge status={item.status} />
          </button>
        ) : (
          <StatusBadge status={item.status} />
        )
      )
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1">
          <a href={item.website} target="_blank" rel="noreferrer" className="p-1.5 text-slate-600 hover:text-blue-600">
            <Globe className="w-4 h-4" />
          </a>
          {canManage && (
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to delete this university?')) {
                  deleteRecord('university', item.id);
                }
              }}
              className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-rose-600"
              title="Delete University"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900">Partner Universities Directory</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
              {universities.length} Universities
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Manage partner universities, application fees, intakes, and requirements across all partner destinations.</p>
        </div>
        {canManage && (
          <Button onClick={() => setIsAddOpen(true)} icon={<PlusCircle className="w-4 h-4" />}>
            Add New University
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={universities}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name} ${item.country} ${item.city}`}
        searchPlaceholder="Search university by name or country..."
        filters={[
          {
            key: 'country',
            label: 'Country',
            options: COUNTRIES.map(c => ({ label: c, value: c }))
          }
        ]}
      />

      {/* MODAL: Add University */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Partner University">
        <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">University Name *</label>
            <input
              type="text"
              value={newUniForm.name}
              onChange={e => setNewUniForm({ ...newUniForm, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="e.g. University of Melbourne"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Country *</label>
              <select
                value={newUniForm.country}
                onChange={e => setNewUniForm({ ...newUniForm, country: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                required
              >
                {COUNTRIES.map(country => (
                  <option key={country} value={country}>{country}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                value={newUniForm.city}
                onChange={e => setNewUniForm({ ...newUniForm, city: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="e.g. Melbourne"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tuition Fee Range</label>
              <input
                type="text"
                value={newUniForm.tuitionFee}
                onChange={e => setNewUniForm({ ...newUniForm, tuitionFee: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="e.g. $25,000 - $35,000 / Year"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Application Fee</label>
              <input
                type="text"
                value={newUniForm.applicationFee}
                onChange={e => setNewUniForm({ ...newUniForm, applicationFee: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="e.g. $100 / Free"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Campus</label>
              <input
                type="text"
                value={newUniForm.campus}
                onChange={e => setNewUniForm({ ...newUniForm, campus: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Processing Time</label>
              <input
                type="text"
                value={newUniForm.processingTime}
                onChange={e => setNewUniForm({ ...newUniForm, processingTime: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Official Website</label>
            <input
              type="text"
              value={newUniForm.website}
              onChange={e => setNewUniForm({ ...newUniForm, website: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="https://..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save University</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
