import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useStore';
import { Send, Search, CheckCheck, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const StaffMessages: React.FC = () => {
  const { currentUser, messages, sendMessage, fetchMessages, staffList } = useAppStore();
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('ADMIN');
  const [messageInput, setMessageInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Auto-sync polling every 4 seconds
  useEffect(() => {
    fetchMessages();
    const interval = setInterval(() => {
      fetchMessages();
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Virtual Admin contact + all other staff members (excluding self)
  const contacts = [
    {
      id: 'ADMIN',
      name: 'System Admin (Head Office)',
      role: 'admin',
      designation: 'Enterprise Management',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      referralNumber: 'HQ-ADMIN'
    },
    ...staffList
      .filter(s => s.id !== currentUser?.id && (s as any).userId !== currentUser?.id && s.email !== currentUser?.email)
      .map(s => ({
        id: s.id,
        userId: (s as any).userId,
        name: s.name,
        role: s.role,
        designation: s.designation,
        avatar: s.avatar,
        referralNumber: s.referralNumber
      }))
  ];

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.designation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.referralNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeContact = contacts.find(c => c.id === selectedRecipientId) || contacts[0];

  // Match messages between currentUser and activeContact
  const threadMessages = messages.filter(m => {
    if (!currentUser || !activeContact) return false;

    const myId = currentUser.id;

    if (activeContact.id === 'ADMIN') {
      // Chat with admin: Match if message was received by Admin OR sent by Admin, or recipient name is Admin
      const recRole = (m.receiverRole || '').toLowerCase();
      const sndRole = (m.senderRole || '').toLowerCase();
      const recName = (m.receiverName || '').toLowerCase();
      const sndName = (m.senderName || '').toLowerCase();

      const isAdminMsg =
        recRole === 'admin' ||
        sndRole === 'admin' ||
        recName.includes('admin') ||
        sndName.includes('admin') ||
        m.receiverId === '6ab93b1629d24aa36dd51f22' ||
        m.receiverId === '6ab93b1729d24aa36dd51f2e' ||
        m.senderId === '6ab93b1629d24aa36dd51f22' ||
        m.senderId === '6ab93b1729d24aa36dd51f2e';

      const isMyMsg =
        m.senderId === myId ||
        (m as any).senderUserId === myId ||
        m.receiverId === myId ||
        (m as any).receiverUserId === myId ||
        m.senderName === currentUser.name ||
        m.receiverName === currentUser.name;

      return isAdminMsg && isMyMsg;
    }

    // Chat with peer staff/agent/processor
    const cId = activeContact.id;
    const cUserId = (activeContact as any).userId;

    const isMatch =
      ((m.senderId === myId || (m as any).senderUserId === myId) && (m.receiverId === cId || m.receiverId === cUserId)) ||
      ((m.senderId === cId || m.senderId === cUserId) && (m.receiverId === myId || (m as any).receiverUserId === myId));

    return isMatch;
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeContact) return;

    try {
      const recipientPayloadId = activeContact.id === 'ADMIN' ? 'ADMIN' : ((activeContact as any).userId || activeContact.id);

      await sendMessage({
        conversationId: `conv-${currentUser?.id}-${activeContact.id}`,
        senderId: currentUser?.id || 'staff-01',
        senderName: currentUser?.name || 'Staff Member',
        senderRole: (currentUser?.role as any) || 'staff',
        receiverId: recipientPayloadId,
        receiverName: activeContact.name,
        subject: 'Internal Team Message',
        content: messageInput
      });

      setMessageInput('');
    } catch (err: any) {
      alert(`Failed to send message: ${err?.message || 'Error'}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" /> Team Communications Hub
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Chat directly with Admin, Processors, Education Consultants, and Partner Agents in real time.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[550px]">
        {/* Contacts Sidebar */}
        <div className="border-r border-slate-200 flex flex-col">
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search staff, processors, admin..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredContacts.map(contact => {
              const isSelected = selectedRecipientId === contact.id;
              const isAdmin = contact.id === 'ADMIN';
              return (
                <div
                  key={contact.id}
                  onClick={() => setSelectedRecipientId(contact.id)}
                  className={`p-3.5 cursor-pointer flex items-center gap-3 transition-colors ${isSelected ? 'bg-blue-50/70 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                    }`}
                >
                  <div className="relative">
                    <img
                      src={contact.avatar}
                      alt={contact.name}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200"
                    />
                    {isAdmin && (
                      <span className="absolute -bottom-1 -right-1 bg-amber-500 text-white rounded-full p-0.5">
                        <ShieldCheck className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-900 truncate">{contact.name}</span>
                      {isAdmin ? (
                        <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                          HQ ADMIN
                        </span>
                      ) : (
                        <span className="text-[10px] text-blue-600 font-mono font-medium">{contact.referralNumber}</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">{contact.designation}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Message Thread */}
        <div className="md:col-span-2 flex flex-col bg-slate-50/30">
          {/* Active Contact Header */}
          <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={activeContact?.avatar}
                alt={activeContact?.name}
                className="w-9 h-9 rounded-full object-cover border border-slate-200"
              />
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  {activeContact?.name}
                  {activeContact?.id === 'ADMIN' && (
                    <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      Administrator
                    </span>
                  )}
                </h3>
                <span className="text-[10px] text-slate-500">{activeContact?.designation}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Active Channel</span>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {threadMessages.length > 0 ? (
              threadMessages.map(msg => {
                const isMe = msg.senderId === currentUser?.id || msg.senderName === currentUser?.name;
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-md p-3 rounded-2xl text-xs shadow-2xs ${isMe
                          ? 'bg-blue-600 text-white rounded-br-xs'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                        }`}
                    >
                      <div className="font-semibold text-[10px] mb-1 opacity-80">{msg.senderName}</div>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      <div className="text-[9px] text-right mt-1.5 opacity-70 flex items-center justify-end gap-1">
                        <span>{msg.sentAt}</span>
                        {isMe && <CheckCheck className="w-3 h-3" />}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <Users className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-xs font-medium">No messages exchanged with {activeContact?.name} yet.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Send a message below to start communicating.</p>
              </div>
            )}
          </div>

          {/* Composer */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex gap-2">
            <input
              type="text"
              placeholder={`Write message to ${activeContact?.name}...`}
              value={messageInput}
              onChange={e => setMessageInput(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button type="submit" size="sm" icon={<Send className="w-3.5 h-3.5" />}>
              Send
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
