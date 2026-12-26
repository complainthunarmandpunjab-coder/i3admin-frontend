import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useStore';
import { Send } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const AdminMessages: React.FC = () => {
  const { messages, sendMessage, fetchMessages, staffList, sendStudentNotification, students, currentUser } = useAppStore();
  const [activeTab, setActiveTab] = useState<'staff' | 'student'>('staff');
  const [selectedStaffId, setSelectedStaffId] = useState(staffList[0]?.id || '');
  const [messageInput, setMessageInput] = useState('');

  // Auto-poll messages every 4 seconds to ensure real-time chat sync
  useEffect(() => {
    fetchMessages();
    const interval = setInterval(() => {
      fetchMessages();
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Student Notification State
  const [notifForm, setNotifForm] = useState({
    title: '',
    message: '',
    isGlobal: true,
    studentId: '',
    type: 'info'
  });

  const targetStaff = staffList.find(s => s.id === selectedStaffId) || staffList[0];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !targetStaff) return;

    const receiverTargetId = (targetStaff as any).userId || targetStaff.id;

    try {
      await sendMessage({
        conversationId: `conv-${currentUser?.id}-${targetStaff.id}`,
        senderId: currentUser?.id || 'admin-01',
        senderName: currentUser?.name || 'Admin',
        senderRole: currentUser?.role || 'admin',
        receiverId: receiverTargetId,
        receiverName: targetStaff.name,
        subject: 'Directive / Team Chat',
        content: messageInput
      });
      setMessageInput('');
    } catch (err: any) {
      alert(`Failed to send message: ${err?.message || 'Error'}`);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.title.trim() || !notifForm.message.trim()) return;
    try {
      await sendStudentNotification(notifForm);
      alert('Notification sent successfully to student(s)');
      setNotifForm({ ...notifForm, title: '', message: '' });
    } catch(err: any) {
      alert('Failed to send notification: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Communications Hub</h1>
        <p className="text-xs text-slate-500 mt-1">Broadcast directives, communicate with staff, and send student notifications.</p>
      </div>

      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('staff')}
          className={`px-4 py-2 font-medium text-sm border-b-2 ${activeTab === 'staff' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          Staff & Team Chat
        </button>
        {currentUser?.role === 'admin' && (
          <button
            onClick={() => setActiveTab('student')}
            className={`px-4 py-2 font-medium text-sm border-b-2 ${activeTab === 'student' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Student Notifications
          </button>
        )}
      </div>

      {activeTab === 'staff' ? (

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[550px]">
        {/* Staff Members Selection Sidebar */}
        <div className="border-r border-slate-200 flex flex-col">
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Select Staff Member</h3>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {staffList.map(st => (
              <div
                key={st.id}
                onClick={() => setSelectedStaffId(st.id)}
                className={`p-3.5 cursor-pointer flex items-center gap-3 transition-colors ${
                  selectedStaffId === st.id ? 'bg-blue-50/60 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                }`}
              >
                <img src={st.avatar} alt={st.name} className="w-8 h-8 rounded-full object-cover" />
                <div>
                  <div className="font-semibold text-xs text-slate-900">{st.name}</div>
                  <div className="text-[10px] text-blue-600 font-mono">REF: {st.referralNumber}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Message Thread */}
        <div className="md:col-span-2 flex flex-col bg-slate-50/30">
          <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={targetStaff?.avatar} alt={targetStaff?.name} className="w-9 h-9 rounded-full object-cover" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">{targetStaff?.name}</h3>
                <span className="text-[10px] text-slate-500">{targetStaff?.designation} • {targetStaff?.office}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.filter(m => {
              if (!targetStaff) return false;
              const tId = targetStaff.id;
              const tUserId = (targetStaff as any).userId;
              const tName = targetStaff.name?.trim().toLowerCase();

              const recId = m.receiverId;
              const sndId = m.senderId;
              const recName = (m.receiverName || '').trim().toLowerCase();
              const sndName = (m.senderName || '').trim().toLowerCase();

              const isDirectMatch =
                recId === tId ||
                recId === tUserId ||
                sndId === tId ||
                sndId === tUserId ||
                (tName && (recName === tName || sndName === tName));

              return isDirectMatch;
            }).map(msg => (
              <div key={msg.id} className={`flex ${msg.senderRole === 'admin' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-md p-3 rounded-xl text-xs ${msg.senderRole === 'admin' ? 'bg-slate-900 text-white' : 'bg-white border text-slate-800'}`}>
                  <div className="font-semibold text-[10px] mb-1 opacity-80">{msg.senderName}</div>
                  <p>{msg.content}</p>
                  <div className="text-[9px] text-right mt-1 opacity-70">{msg.sentAt}</div>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex gap-2">
            <input
              type="text"
              placeholder={`Send message to ${targetStaff?.name}...`}
              value={messageInput}
              onChange={e => setMessageInput(e.target.value)}
              className="flex-1 px-3 py-2 border rounded-lg text-xs"
            />
            <Button type="submit" size="sm" icon={<Send className="w-3.5 h-3.5" />}>
              Send Directive
            </Button>
          </form>
        </div>
      </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 max-w-2xl">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Send Notification to Students</h2>
          <form onSubmit={handleSendNotification} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Target Audience</label>
              <select
                value={notifForm.isGlobal ? 'all' : 'single'}
                onChange={e => setNotifForm({ ...notifForm, isGlobal: e.target.value === 'all', studentId: '' })}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="all">All Students (Global Broadcast)</option>
                <option value="single">Specific Student</option>
              </select>
            </div>
            
            {!notifForm.isGlobal && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Select Student *</label>
                <select
                  value={notifForm.studentId}
                  onChange={e => setNotifForm({ ...notifForm, studentId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  required
                >
                  <option value="">-- Select Student --</option>
                  {students.map(st => (
                    <option key={st.id} value={st.id}>{st.name} ({st.email})</option>
                  ))}
                </select>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Notification Title *</label>
              <input
                type="text"
                value={notifForm.title}
                onChange={e => setNotifForm({ ...notifForm, title: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="e.g. Important Update Regarding Intake"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Message Content *</label>
              <textarea
                value={notifForm.message}
                onChange={e => setNotifForm({ ...notifForm, message: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg h-32"
                placeholder="Write your notification message here..."
                required
              />
            </div>

            <div className="pt-2">
              <Button type="submit" className="w-full" icon={<Send className="w-4 h-4" />}>
                Push Notification
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
