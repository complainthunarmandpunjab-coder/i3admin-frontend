import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  Smartphone,
  ArrowRight,
  Sparkles,
  Zap,
  RotateCcw
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';

export const QrMobileAuth: React.FC = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId') || '';

  const [savedPhone, setSavedPhone] = useState<string>('');
  const [savedName, setSavedName] = useState<string>('');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [rememberDevice, setRememberDevice] = useState<boolean>(true);
  const [showManualInput, setShowManualInput] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [approvedUser, setApprovedUser] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // First-time device Email OTP state
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [verifiedIp, setVerifiedIp] = useState('');

  // Check if this mobile device already has a registered phone / SIM remembered
  useEffect(() => {
    try {
      const storedPhone = localStorage.getItem('i3_sim_phone') || '';
      const storedName = localStorage.getItem('i3_sim_user_name') || '';
      if (storedPhone) {
        setSavedPhone(storedPhone);
        setPhoneInput(storedPhone);
        if (storedName) {
          setSavedName(storedName);
        }
        // Auto-approve instantly if device was previously verified!
        if (sessionId && !isApproved && !isLoading) {
          handleApprove(storedPhone);
        }
      } else {
        setShowManualInput(true);
      }
    } catch {
      setShowManualInput(true);
    }
  }, [sessionId]);

  const handleApprove = async (numberToApprove?: string, submittedOtp?: string) => {
    const targetPhone = (numberToApprove || phoneInput || savedPhone).trim();
    if (!targetPhone) {
      setErrorMessage('Please enter your registered mobile number.');
      return;
    }
    if (!sessionId) {
      setErrorMessage('Invalid QR session. Please scan the QR code again.');
      return;
    }
    if (requiresOtp && !(submittedOtp ?? otpInput).trim()) {
      setErrorMessage('Please enter the 6-digit OTP sent to your registered email.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      let existingDeviceToken = '';
      try {
        existingDeviceToken = localStorage.getItem('i3_qr_device_token') || '';
      } catch {
        /* ignore */
      }

      const res = await apiClient.post<any>('/auth/qr-approve', {
        sessionId,
        phone: targetPhone,
        deviceToken: existingDeviceToken || undefined,
        otp: requiresOtp ? (submittedOtp ?? otpInput).trim() : undefined
      });

      if (res?.requiresOtp) {
        setRequiresOtp(true);
        setMaskedEmail(res.maskedEmail || 'your registered email');
        setShowManualInput(true);
        return;
      }

      setIsApproved(true);
      setRequiresOtp(false);
      const user = res.user || {};
      setApprovedUser(user);
      if (res?.ip) setVerifiedIp(res.ip);

      try {
        if (res?.deviceToken) {
          localStorage.setItem('i3_qr_device_token', res.deviceToken);
        }
        if (rememberDevice) {
          localStorage.setItem('i3_sim_phone', targetPhone);
          if (user.name) {
            localStorage.setItem('i3_sim_user_name', user.name);
          }
        }
      } catch {
        /* ignore */
      }
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message || err?.message || 'Verification failed. Make sure your phone number matches your CRM profile.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const maskPhone = (p: string) => {
    if (!p || p.length < 7) return p;
    return p.slice(0, 4) + ' ••• •• ' + p.slice(-3);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 sm:p-6 font-sans">
      {/* Header */}
      <div className="max-w-md w-full mx-auto pt-6 text-center space-y-3">
        <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-xl">
          <img
            src="/i3_logo-removebg-preview.png"
            alt="i3 Global"
            className="h-10 w-auto object-contain"
          />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center justify-center gap-2">
            <Smartphone className="w-5 h-5 text-indigo-400" />
            Mobile SIM Login Verification
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authorize your desktop CRM login via your registered phone number
          </p>
        </div>
      </div>

      {/* Main Body */}
      <div className="max-w-md w-full mx-auto my-auto py-6">
        {isApproved ? (
          <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
              <CheckCircle className="w-10 h-10" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" /> Desktop Authenticated
              </span>
              <h2 className="text-2xl font-extrabold text-white">Access Granted!</h2>
              <p className="text-xs text-slate-300 mt-1">
                Welcome back, <span className="font-semibold text-emerald-300">{approvedUser?.name || 'Authorized User'}</span>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 text-left space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Account Role:</span>
                <span className="font-semibold text-white uppercase">{approvedUser?.role || 'Staff'}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Verification Method:</span>
                <span className="text-emerald-400 font-medium">SIM + Trusted Device</span>
              </div>
              {verifiedIp && (
                <div className="flex justify-between text-slate-400">
                  <span>Trusted Device IP:</span>
                  <span className="font-mono text-indigo-300">{verifiedIp}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Status:</span>
                <span className="text-emerald-400 font-semibold">Desktop Synced & Logged In</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 animate-pulse">
              You can now look at your computer screen — your dashboard is open!
            </p>
          </div>
        ) : (
          <div className="bg-slate-900/80 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl backdrop-blur-xl">
            {/* Session Status Banner */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.04] border border-white/10 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-slate-300 font-medium">Desktop Linked</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                Session: {sessionId.slice(0, 8)}...
              </span>
            </div>

            {/* Error Message Alert */}
            {errorMessage && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-rose-950/60 border border-rose-500/30 text-rose-200 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* CASE 1: Device Already Remembers This Phone / SIM (Instant 1-Tap Mode) */}
            {savedPhone && !showManualInput ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                      <Zap className="w-3 h-3" /> Recognized Phone / SIM
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowManualInput(true)}
                      className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Change Number
                    </button>
                  </div>

                  <div>
                    {savedName && (
                      <p className="text-sm font-bold text-white">{savedName}</p>
                    )}
                    <p className="font-mono text-base font-semibold text-indigo-200 mt-0.5">
                      {maskPhone(savedPhone)}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    This phone is verified. Tap below to log in instantly without typing anything.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleApprove(savedPhone)}
                  className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 active:scale-[0.98] text-white font-extrabold text-sm shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Logging in Desktop...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 fill-white" />
                      1-Tap Approve Desktop Login
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            ) : (
              /* CASE 2: Clean Phone Number Input (Only user's own number, NO OTHER IDs) */
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-white tracking-wide">
                    Registered Mobile / SIM Number
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Enter the phone number registered in your i3 Global CRM profile.
                  </p>
                  <div className="relative mt-2">
                    <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="w-full pl-10 pr-4 py-3.5 bg-white/[0.07] border border-white/15 rounded-2xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white/[0.1] font-mono tracking-wide"
                      autoFocus
                    />
                  </div>
                </div>

                {/* Remember device checkbox */}
                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-800"
                  />
                  <span>Remember this phone (next time 1-tap login bina typing ke)</span>
                </label>

                {savedPhone && showManualInput && (
                  <button
                    type="button"
                    onClick={() => setShowManualInput(false)}
                    className="text-xs text-indigo-400 hover:underline block cursor-pointer"
                  >
                    ← Back to remembered phone ({maskPhone(savedPhone)})
                  </button>
                )}

                {/* First-Time Device Email OTP Input */}
                {requiresOtp && (
                  <div className="p-4 rounded-2xl bg-indigo-950/50 border border-indigo-500/40 space-y-2.5 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-300">Email OTP Verification</span>
                      <span className="text-[10px] font-mono text-slate-400">5 min expiry</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      First-time login from this phone. Enter the 6-digit OTP sent to <strong className="text-white">{maskedEmail}</strong>. Once verified, this phone &amp; IP will be trusted automatically.
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit OTP"
                      className="w-full px-4 py-3 bg-white/[0.08] border border-indigo-400/40 rounded-xl text-center text-lg font-mono font-bold tracking-[0.4em] text-white placeholder:text-slate-500 placeholder:tracking-normal placeholder:text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      autoFocus
                    />
                  </div>
                )}

                <button
                  type="button"
                  disabled={isLoading || !phoneInput.trim() || (requiresOtp && otpInput.trim().length < 6)}
                  onClick={() => handleApprove()}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 active:scale-[0.98] text-white font-bold text-sm shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {requiresOtp ? 'Verifying OTP & Saving Phone...' : 'Verifying SIM & Linking Desktop...'}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-5 h-5" />
                      {requiresOtp ? 'Verify OTP & Approve Login' : 'Approve Desktop Login'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center text-[11px] text-slate-500 max-w-md mx-auto py-2">
        Protected by i3 Global Enterprise Multi-Factor Verification • 2026
      </div>
    </div>
  );
};

export default QrMobileAuth;
