import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { apiClient } from '../../services/apiClient';
import { useAppStore } from '../../store/useStore';
import type { Student } from '../../types';
import { FileCheck2, Send, ShieldCheck, Globe, DollarSign } from 'lucide-react';

interface PrepareConsentModalProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PrepareConsentModal: React.FC<PrepareConsentModalProps> = ({
  student,
  isOpen,
  onClose
}) => {
  const { currentUser, fetchInitialData } = useAppStore();

  const [country, setCountry] = useState('');
  const [totalFee, setTotalFee] = useState<string>('');
  const [initialPayment, setInitialPayment] = useState<string>('');
  const [secondPayment, setSecondPayment] = useState<string>('');
  const [thirdPayment, setThirdPayment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (student) {
      setCountry(student.consentAgreement?.country || student.country || 'United Kingdom');
      if (student.consentAgreement) {
        setTotalFee(student.consentAgreement.totalFee ? String(student.consentAgreement.totalFee) : '');
        setInitialPayment(student.consentAgreement.initialPayment ? String(student.consentAgreement.initialPayment) : '');
        setSecondPayment(student.consentAgreement.secondPayment ? String(student.consentAgreement.secondPayment) : '');
        setThirdPayment(student.consentAgreement.thirdPayment ? String(student.consentAgreement.thirdPayment) : '');
      } else {
        setTotalFee('');
        setInitialPayment('');
        setSecondPayment('');
        setThirdPayment('');
      }
    }
  }, [student]);

  if (!student) return null;

  const agreementDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const referenceNumber =
    (currentUser as any)?.referralNumber || student.referralNumber || 'I3-CONSENT-01';
  const numericTotalFee =
    Number(totalFee || 0) > 0
      ? Number(totalFee)
      : Number(initialPayment || 0) + Number(secondPayment || 0) + Number(thirdPayment || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!country.trim()) {
      alert('Please enter the target Country.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiClient.post<any>(`/students/${student.id}/prepare-consent`, {
        country: country.trim(),
        totalFee: numericTotalFee,
        initialPayment: Number(initialPayment || 0),
        secondPayment: Number(secondPayment || 0),
        thirdPayment: Number(thirdPayment || 0)
      });
      await fetchInitialData();
      if (res && res.emailSent === false) {
        alert(
          `${student.name} has been approved and the Consent Form is prepared, BUT the email could not be sent to ${student.email}. Please configure SMTP_PASSWORD in backend .env for notification@i3consultant.com.`
        );
      } else {
        alert(
          `Success! ${student.name} has been approved and the Consultancy Services Agreement has been prepared. An approval email has been sent to ${student.email}.`
        );
      }
      onClose();
    } catch (err: any) {
      alert(err?.message || 'Failed to prepare consent agreement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Prepare I3 Consultancy Consent Form & Approve Student"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 flex items-start gap-2.5">
          <FileCheck2 className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">CONSULTANCY SERVICES AGREEMENT (I3 CONSULTANT)</p>
            <p className="text-[11px] text-indigo-700 mt-0.5">
              Agreement Date, Reference Number, and Client/Applicant details are auto-filled below. Enter the target Country and Clause 6 Consultancy Fees, then submit to approve the student&apos;s login.
            </p>
          </div>
        </div>

        {/* Auto-filled Agreement Header & Client Box */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Agreement Header (Auto-Filled)</p>
            <p><span className="font-semibold text-slate-700">Agreement Date:</span> {agreementDate}</p>
            <p><span className="font-semibold text-slate-700">Reference:</span> <span className="font-mono font-bold text-indigo-700">{referenceNumber}</span></p>
            <p><span className="font-semibold text-slate-700">Consultant:</span> I3 CONSULTANT, Pakistan</p>
            <p><span className="font-semibold text-slate-700">Authorized Rep:</span> Imran Kamboh, CEO</p>
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Client / Applicant (Auto-Filled)</p>
            <p><span className="font-semibold text-slate-700">Full Name:</span> {student.name}</p>
            <p><span className="font-semibold text-slate-700">CNIC:</span> {student.cnic || 'Not Provided'}</p>
            <p><span className="font-semibold text-slate-700">Phone / WhatsApp:</span> {student.phone}</p>
            <p><span className="font-semibold text-slate-700">Email:</span> {student.email}</p>
          </div>
        </div>

        {/* Consultant Input: Target Country */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <Globe className="w-3.5 h-3.5 text-blue-600" /> Target Country (For Agreement) *
          </label>
          <input
            type="text"
            required
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="e.g. United Kingdom, France, Germany"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden"
          />
        </div>

        {/* Clause 6: Consultancy Fees & Payment */}
        <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className="font-bold text-emerald-900 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" /> Clause 6 — CONSULTANCY FEES AND PAYMENT (PKR)
            </h4>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold w-fit">
              Total: PKR {numericTotalFee.toLocaleString()}
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Total Consultancy Fee (PKR) *</label>
            <input
              type="number"
              min={0}
              required
              placeholder="Enter custom total fee (e.g. 150000)"
              value={totalFee}
              onChange={(e) => setTotalFee(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg font-bold text-emerald-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">1st: Initial Registration (PKR) *</label>
              <input
                type="number"
                min={0}
                required
                placeholder="e.g. 50000"
                value={initialPayment}
                onChange={(e) => setInitialPayment(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">2nd: Upon Admission Approval (PKR) *</label>
              <input
                type="number"
                min={0}
                required
                placeholder="e.g. 50000"
                value={secondPayment}
                onChange={(e) => setSecondPayment(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">3rd: Upon Visa Filing (PKR) *</label>
              <input
                type="number"
                min={0}
                required
                placeholder="e.g. 50000"
                value={thirdPayment}
                onChange={(e) => setThirdPayment(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg font-semibold"
              />
            </div>
          </div>
          <p className="text-[11px] text-emerald-800">
            Note: Clause 7 states the Initial Engagement &amp; Case Registration Payment is non-refundable and non-transferable.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Approve Student &amp; Send Login Email</span>
            <Send className="w-3.5 h-3.5" />
          </Button>
        </div>
      </form>
    </Modal>
  );
};
