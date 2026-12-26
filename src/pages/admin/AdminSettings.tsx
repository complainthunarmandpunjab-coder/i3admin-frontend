import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Server, Globe } from 'lucide-react';

export const AdminSettings: React.FC = () => {
  const [systemName, setSystemName] = useState('i3 Global Education Portal');
  const [allowPublicReg, setAllowPublicReg] = useState(true);

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">System & Organization Settings</h1>
        <p className="text-xs text-slate-500 mt-1">Configure CRM global settings, referral policy rules, and system security.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs divide-y divide-slate-100">
        <div className="p-6">
          <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600" /> General CRM Settings
          </h2>
          <div className="space-y-4 max-w-md text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Organization Title</label>
              <input
                type="text"
                value={systemName}
                onChange={e => setSystemName(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
              <div>
                <span className="font-semibold text-slate-800">Referral Number Auto-binding</span>
                <p className="text-[11px] text-slate-500">Automatically link new student registrations to matching Referral Numbers.</p>
              </div>
              <input
                type="checkbox"
                checked={allowPublicReg}
                onChange={e => setAllowPublicReg(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded"
              />
            </label>
            <Button size="sm" onClick={() => alert('Settings saved successfully.')}>Save Organization Settings</Button>
          </div>
        </div>

        <div className="p-6">
          <h2 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
            <Server className="w-4 h-4 text-purple-600" /> Student Portal Integration API
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            The application status model and centralized Activity Log are configured to serve external Student Portals via REST / Webhook endpoints.
          </p>
          <div className="p-3 bg-slate-900 text-slate-200 rounded-lg text-xs font-mono">
            API_ENDPOINT: https://api.i3global.com/v1/applications/status
          </div>
        </div>
      </div>
    </div>
  );
};
