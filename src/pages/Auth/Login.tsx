import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Mail,
  Lock,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  X,
  Sparkles,
  ScanLine,
  Award,
  MapPin,
  Eye,
  EyeOff,
  QrCode,
  KeyRound,
  RefreshCw,
  Smartphone,
  ExternalLink
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useStore';
import { Button } from '../../components/ui/Button';
import { apiClient } from '../../services/apiClient';
import { VantaGlobeBackground } from '../../components/ui/VantaGlobeBackground';
import { playNotificationSound } from '../../utils/sound';

export const Login: React.FC = () => {
  const { login } = useAppStore();
  const navigate = useNavigate();

  const [selectedRole] = useState<'staff' | 'admin'>('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Auth Method Switcher: 'password' | 'qr'
  const [authMethod, setAuthMethod] = useState<'password' | 'qr'>('password');
  const [qrSessionId, setQrSessionId] = useState<string>('');
  const [qrLanIp, setQrLanIp] = useState<string>('');
  const [qrTimeRemaining, setQrTimeRemaining] = useState<number>(120);
  const [qrLoading, setQrLoading] = useState<boolean>(false);
  const [qrExpired, setQrExpired] = useState<boolean>(false);
  const pollingRef = useRef<any>(null);
  const countdownRef = useRef<any>(null);

  // Surprise Access Granted State on Hanging Lanyard Card
  const [verifiedUser, setVerifiedUser] = useState<{
    name: string;
    role: string;
    designation: string;
    referralNumber: string;
    office: string;
    targetRoute: string;
  } | null>(null);

  // Forgot Password Modal & Toast Notification State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const initQrSession = async () => {
    setQrLoading(true);
    setQrExpired(false);
    try {
      const res = await apiClient.post<any>('/auth/qr-init', { role: selectedRole });
      if (res && res.sessionId) {
        setQrSessionId(res.sessionId);
        setQrTimeRemaining(res.expiresInSeconds || 120);
        if (res.lanIp) setQrLanIp(res.lanIp);
      }
    } catch {
      triggerToast('error', 'Failed to generate QR Code. Please check backend connection.');
    } finally {
      setQrLoading(false);
    }
  };

  const qrScanUrl = useMemo(() => {
    if (!qrSessionId) return '';
    const host = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const targetHost = (host === 'localhost' || host === '127.0.0.1') && qrLanIp ? qrLanIp : host;
    return `${window.location.protocol}//${targetHost}${port}/qr-auth?sessionId=${qrSessionId}&role=${selectedRole}`;
  }, [qrSessionId, qrLanIp, selectedRole]);

  const handleQrApproved = (resData: any) => {
    if (resData.accessToken) {
      localStorage.setItem('accessToken', resData.accessToken);
    }
    const actualRole = (resData.user?.role || 'staff').toLowerCase() as 'admin' | 'staff' | 'processor' | 'agent' | 'accountant';
    const userObj: any = {
      id: resData.user?._id || resData.user?.id || 'usr-1',
      name: resData.user?.name,
      email: resData.user?.email,
      role: actualRole,
      phone: resData.staffProfile?.phone || resData.user?.phone || '+92 300 0000000',
      avatar: resData.user?.avatar || resData.staffProfile?.profileImage || '',
      referralNumber: resData.staffProfile?.referralNumber || 'I3-VIP-01',
      designation: resData.staffProfile?.designation || (actualRole === 'accountant' ? 'Accountant' : actualRole === 'agent' ? 'Education Agent' : actualRole === 'processor' ? 'Application Processor' : actualRole === 'admin' ? 'Executive Director' : 'Education Consultant'),
      accessibleTabs: resData.staffProfile?.accessibleTabs || resData.user?.accessibleTabs || [],
      office: resData.staffProfile?.office || 'Lahore HQ',
      city: resData.staffProfile?.city || 'Lahore',
    };

    login(userObj.email, actualRole, userObj);
    playNotificationSound();

    const targetRoute =
      (actualRole as string) === 'receptionist'
        ? '/admin/reception'
        : ((actualRole as string) === 'super_admin' || actualRole === 'admin' || actualRole === 'accountant' || (actualRole as string) === 'manager')
        ? '/admin'
        : actualRole === 'processor'
        ? '/processor'
        : '/staff';

    sessionStorage.setItem('i3_show_vip_surprise', '1');

    setVerifiedUser({
      name: userObj.name || 'VIP Consultant',
      role: actualRole.toUpperCase(),
      designation: userObj.designation,
      referralNumber: userObj.referralNumber || 'I3-PASS-2026',
      office: `${userObj.office} • ${userObj.city}`,
      targetRoute,
    });

    setTimeout(() => {
      navigate(targetRoute);
    }, 1850);
  };

  useEffect(() => {
    if (authMethod === 'qr') {
      initQrSession();
    } else {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    }
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [authMethod, selectedRole]);

  useEffect(() => {
    if (authMethod !== 'qr' || !qrSessionId || qrExpired) return;

    countdownRef.current = setInterval(() => {
      setQrTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          setQrExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    pollingRef.current = setInterval(async () => {
      try {
        const res = await apiClient.get<any>(`/auth/qr-status/${qrSessionId}`);
        if (res && res.status === 'APPROVED') {
          clearInterval(pollingRef.current);
          clearInterval(countdownRef.current);
          handleQrApproved(res);
        } else if (res && res.status === 'EXPIRED') {
          clearInterval(pollingRef.current);
          clearInterval(countdownRef.current);
          setQrExpired(true);
        }
      } catch {
        /* ignore */
      }
    }, 2000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [authMethod, qrSessionId, qrExpired]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await apiClient.post<any>('/auth/login', {
        email,
        password
      });

      if (response && response.user) {
        if (response.accessToken) {
          localStorage.setItem('accessToken', response.accessToken);
        }
        const actualRole = response.user.role.toLowerCase() as 'admin' | 'staff' | 'processor' | 'agent' | 'accountant';
        const userObj: any = {
          id: response.user._id || response.user.id || 'usr-1',
          name: response.user.name,
          email: response.user.email,
          role: actualRole,
          phone: response.staffProfile?.phone || response.user.phone || '+92 300 0000000',
          avatar: response.user.avatar || response.staffProfile?.profileImage || '',
          referralNumber: response.staffProfile?.referralNumber || 'I3-VIP-01',
          designation: response.staffProfile?.designation || (actualRole === 'accountant' ? 'Accountant' : actualRole === 'agent' ? 'Education Agent' : actualRole === 'processor' ? 'Application Processor' : actualRole === 'admin' ? 'Executive Director' : 'Education Consultant'),
          accessibleTabs: response.staffProfile?.accessibleTabs || response.user?.accessibleTabs || [],
          office: response.staffProfile?.office || 'HQ',
          city: response.staffProfile?.city || 'Lahore',
          status: 'active',
          joiningDate: response.staffProfile?.joiningDate || new Date().toISOString().split('T')[0]
        };

        const success = login(email, actualRole, userObj);
        if (!success) {
          setIsLoading(false);
          triggerToast('error', 'Staff account not found in system.');
          return;
        }

        setIsLoading(false);
        playNotificationSound();

        const targetRoute =
          (actualRole as string) === 'receptionist'
            ? '/admin/reception'
            : ((actualRole as string) === 'super_admin' || actualRole === 'admin' || actualRole === 'accountant' || (actualRole as string) === 'manager')
            ? '/admin'
            : actualRole === 'processor'
            ? '/processor'
            : '/staff';

        // Trigger the VIP Surprise Briefing on Dashboard after login!
        sessionStorage.setItem('i3_show_vip_surprise', '1');

        // Flip the Hanging Lanyard Pass into "ACCESS GRANTED" Hologram Badge!
        setVerifiedUser({
          name: userObj.name || 'VIP Consultant',
          role: actualRole.toUpperCase(),
          designation: userObj.designation,
          referralNumber: userObj.referralNumber || 'I3-PASS-2026',
          office: `${userObj.office} • ${userObj.city}`,
          targetRoute,
        });

        setTimeout(() => {
          navigate(targetRoute);
        }, 1850);
      } else {
        setIsLoading(false);
        triggerToast('error', 'Invalid email or password. User not found in database.');
      }
    } catch (err: any) {
      setIsLoading(false);
      triggerToast('error', err.message || 'Invalid credentials. Authentication failed.');
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;

    setIsForgotLoading(true);
    try {
      await apiClient.post('/auth/forgot-password', { email: forgotEmail.trim() });
      setIsForgotLoading(false);
      setShowForgotModal(false);
      triggerToast(
        'success',
        `Password reset link has been sent to ${forgotEmail.trim()}. Please check your Gmail Inbox.`
      );
      setForgotEmail('');
    } catch (err: any) {
      setIsForgotLoading(false);
      triggerToast('error', err?.message || 'Failed to send reset link. Please check the email address.');
    }
  };

  return (
    <div className="min-h-screen text-slate-900 relative overflow-hidden flex flex-col items-center justify-center p-4">
      {/* Vanta.js 3D Globe + Perspective Grid Animated Background */}
      <VantaGlobeBackground />

      {/* Toast Notification Banner */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold border transition-all animate-bounce ${toast.type === 'success'
            ? 'bg-emerald-900 text-emerald-100 border-emerald-700'
            : 'bg-rose-900 text-rose-100 border-rose-700'
            }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Centered Brand Logo & Title Above Card (Matching Reference Layout) */}
      <div className="relative z-10 w-full max-w-[490px] mx-auto flex flex-col items-center">
        <div className="text-center mb-6 flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-white shadow-xl border-2 border-[#DF9E04]/80 flex items-center justify-center p-2.5 mb-3.5">
            <img
              src="/i3_logo-removebg-preview.png"
              alt="i3 Global Education"
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">
            i3 Global Education
          </h2>
          <p className="text-sm text-sky-200/85 font-normal mt-1">
            Enterprise Study Abroad CRM
          </p>
        </div>

        {/* White Glassmorphism Login Card */}
        <div
          className={`w-full min-h-[520px] flex flex-col justify-between bg-white/95 backdrop-blur-2xl text-slate-900 rounded-[24px] shadow-[0_28px_70px_rgba(2,12,34,0.45)] border overflow-hidden relative transition-all duration-500 ${
            verifiedUser
              ? 'border-emerald-400/80 shadow-[0_0_55px_rgba(16,185,129,0.35)] scale-[1.02]'
              : 'border-white/90'
          }`}
        >
          {/* Subtle Top Glass Accent Line (i3 Navy & Gold) */}
          <div
            className={`h-1.5 w-full ${
              verifiedUser
                ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400'
                : 'bg-gradient-to-r from-[#032E65] via-[#1D4ED8] to-[#DF9E04]'
            }`}
          />

            {verifiedUser ? (
              /* Verified Workspace Unlock Reveal (White Glassmorphism) */
              <div className="px-7 py-8 space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse" />

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 animate-spin" /> Access Granted
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-600">
                    <ScanLine className="w-4 h-4" /> VERIFIED
                  </span>
                </div>

                <div className="py-1">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400 font-medium">
                    Authorized Workspace User
                  </p>
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1 leading-tight">
                    {verifiedUser.name}
                  </h2>
                  <p className="text-xs font-medium text-emerald-600 mt-1 flex items-center gap-1.5">
                    <Award className="w-4 h-4" /> {verifiedUser.designation}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-white/80 border border-slate-200/80 text-xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Staff ID</span>
                    <span className="font-mono font-semibold text-slate-800">{verifiedUser.referralNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Station</span>
                    <span className="font-medium text-slate-800 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-sky-500" /> {verifiedUser.office}
                    </span>
                  </div>
                </div>

                <div className="pt-1 text-center">
                  <p className="text-xs text-emerald-600 font-medium animate-pulse">
                    Launching your CRM Workspace...
                  </p>
                </div>
              </div>
            ) : (
              /* Login Body */
              <div className="flex-1 flex flex-col justify-center px-8 sm:px-10 py-10 sm:py-12 space-y-7">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900 leading-none">
                      Portal Sign In
                    </h1>
                    <p className="text-xs font-normal text-slate-500 mt-2">
                      Enter your ID or email to continue
                    </p>
                  </div>
                  {/* Method Switcher Pill */}
                  <div className="flex bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAuthMethod('password')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer ${
                        authMethod === 'password'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                      title="Log in with Password"
                    >
                      <KeyRound className="w-3 h-3" /> Pin
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMethod('qr')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer ${
                        authMethod === 'qr'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                      title="Log in with Mobile SIM QR Scan"
                    >
                      <QrCode className="w-3 h-3" /> QR Scan
                    </button>
                  </div>
                </div>

                {authMethod === 'qr' ? (
                  /* QR Code Login Mode */
                  <div className="space-y-3 pt-1">
                    <div className="relative mx-auto w-44 h-44 bg-white p-2.5 rounded-2xl shadow-lg flex flex-col items-center justify-center border border-slate-200 overflow-hidden group">
                      {qrLoading ? (
                        <div className="flex flex-col items-center justify-center gap-2 text-slate-800">
                          <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
                          <span className="text-[11px] font-medium">Generating QR...</span>
                        </div>
                      ) : qrExpired ? (
                        <div className="flex flex-col items-center justify-center gap-2 text-center p-2">
                          <AlertCircle className="w-7 h-7 text-rose-500" />
                          <span className="text-xs font-medium text-slate-800 leading-tight">QR Expired</span>
                          <button
                            type="button"
                            onClick={initQrSession}
                            className="mt-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium rounded-lg shadow cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" /> Refresh
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_12px_#38bdf8] animate-[bounce_2s_infinite]" />
                          <QRCodeSVG
                            value={qrScanUrl}
                            size={152}
                            level="H"
                            includeMargin={false}
                            imageSettings={{
                              src: '/i3_logo-removebg-preview.png',
                              x: undefined,
                              y: undefined,
                              height: 30,
                              width: 30,
                              excavate: true,
                            }}
                          />
                        </>
                      )}
                    </div>

                    <div className="text-center space-y-1">
                      <div className="flex items-center justify-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-mono font-medium text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                          SIM Match Active
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className={`font-mono text-xs font-medium ${qrTimeRemaining < 20 ? 'text-rose-500 animate-pulse' : 'text-slate-600'}`}>
                          {Math.floor(qrTimeRemaining / 60)}:{(qrTimeRemaining % 60) < 10 ? '0' : ''}{qrTimeRemaining % 60}
                        </span>
                        <button
                          type="button"
                          onClick={initQrSession}
                          title="Refresh QR Code"
                          className="text-slate-400 hover:text-slate-700 transition-colors p-0.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Scan with phone camera to verify &amp; sign in
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600 text-[11px]">
                        <Smartphone className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>Mobile Simulation:</span>
                      </div>
                      <a
                        href={qrScanUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-medium flex items-center gap-1 transition-all"
                      >
                        Open Scanner <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  /* Standard Password Login Form */
                  <form onSubmit={handleFormSubmit} className="space-y-6">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 tracking-wide mb-2">
                        Username / Email / ID
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          placeholder="Enter username or email"
                          className="w-full pl-10 pr-4 py-3.5 bg-white/85 border border-slate-200/90 rounded-xl text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-medium text-slate-600 tracking-wide">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotEmail(email);
                            setShowForgotModal(true);
                          }}
                          className="text-xs text-indigo-600 font-normal hover:underline cursor-pointer"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-10 py-3.5 bg-white/85 border border-slate-200/90 rounded-xl text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all"
                          required
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowPassword((prev) => !prev);
                          }}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer p-1"
                          title={showPassword ? 'Hide password' : 'Show password'}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4 pointer-events-none" />
                          ) : (
                            <Eye className="w-4 h-4 pointer-events-none" />
                          )}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full py-3.5 mt-2 rounded-xl font-medium bg-gradient-to-r from-[#032E65] to-[#1D4ED8] hover:from-[#043b82] hover:to-[#2563EB] text-white border-0 shadow-lg shadow-[#032E65]/25 cursor-pointer"
                      isLoading={isLoading}
                      icon={<ArrowRight className="w-4 h-4" />}
                    >
                      Sign In
                    </Button>
                  </form>
                )}
              </div>
            )}

            {/* Clean White Glass Footer */}
            <div className="px-7 py-3.5 bg-slate-50/70 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-normal text-slate-500">
              <span>i3 Global Education CRM</span>
              <span>Secure Workspace</span>
            </div>
          </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowForgotModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Reset Password</h3>
                <p className="text-xs text-slate-500">Enter your email address to receive reset instructions.</p>
              </div>
            </div>

            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <Button type="submit" isLoading={isForgotLoading}>
                  Send Password Reset Link
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
