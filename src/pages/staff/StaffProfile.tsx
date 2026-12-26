import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../../store/useStore';
import { apiClient } from '../../services/apiClient';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  ShieldCheck,
  User as UserIcon,
  Camera,
  Save,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff
} from 'lucide-react';
import type { Staff } from '../../types';

export const StaffProfile: React.FC = () => {
  const { currentUser, updateProfile, changePassword } = useAppStore();
  const staff = currentUser as Staff;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAgent = staff?.role === 'agent';

  // Profile fields state
  const [name, setName] = useState(staff?.name || '');
  const [phone, setPhone] = useState(staff?.phone || '');
  const [avatar, setAvatar] = useState(staff?.avatar || '');
  const [liveLocation, setLiveLocation] = useState(staff?.liveLocation || '');

  useEffect(() => {
    if (staff) {
      setName(staff.name || '');
      setPhone(staff.phone || '');
      setAvatar(staff.avatar || '');
      setLiveLocation(staff.liveLocation || '');
    }
  }, [staff?.id, staff?.name, staff?.phone, staff?.avatar, staff?.liveLocation]);

  // Password fields state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Status & loading states
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Handle Cloudinary Avatar Upload
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileError('Please upload a valid image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Image size should be less than 5MB.');
      return;
    }

    try {
      setIsUploadingAvatar(true);
      setProfileError('');
      setProfileSuccess('');

      const result = await apiClient.uploadFile(file);
      const uploadedUrl = result.url;

      if (!uploadedUrl) {
        throw new Error('Upload succeeded but no image URL was returned.');
      }

      setAvatar(uploadedUrl);
      // Automatically save to profile in backend
      await updateProfile({ avatar: uploadedUrl });
      setProfileSuccess('Profile picture updated successfully on Cloudinary!');
      setTimeout(() => setProfileSuccess(''), 4000);
    } catch (err: any) {
      console.error('Avatar upload error:', err);
      setProfileError(err?.message || 'Failed to upload profile picture to Cloudinary.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Handle Profile Update (Name, Phone & Live Location)
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingProfile(true);
      setProfileError('');
      setProfileSuccess('');

      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        liveLocation: liveLocation.trim(),
        avatar: avatar
      });

      setProfileSuccess('Profile details updated successfully!');
      setTimeout(() => setProfileSuccess(''), 4000);
    } catch (err: any) {
      console.error('Profile update error:', err);
      setProfileError(err?.message || 'Failed to update profile details.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Password Change
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword) {
      setPasswordError('Current password is required.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    try {
      setIsSavingPassword(true);
      await changePassword(currentPassword, newPassword);
      setPasswordSuccess('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(''), 4000);
    } catch (err: any) {
      console.error('Password change error:', err);
      setPasswordError(err?.message || 'Failed to update password. Please check your current password.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const defaultAvatar = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250';

  return (
    <div className="max-w-4xl space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          {isAgent ? 'Education Agent Profile' : 'Consultant Profile'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {isAgent
            ? 'Your registered agency credentials, live location, and referral identifier.'
            : 'Your registered office credentials, live branch location, and referral identifier.'}
        </p>
      </div>

      {/* Profile Overview Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 flex items-end justify-between">
          <div className="flex items-center gap-4 translate-y-8">
            <div className="relative group">
              <img
                src={avatar || staff?.avatar || defaultAvatar}
                alt={staff?.name || 'Staff Member'}
                className="w-24 h-24 rounded-xl object-cover ring-4 ring-white shadow-md bg-white"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                className="absolute inset-0 rounded-xl bg-black/50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-not-allowed"
                title="Change Avatar (Upload to Cloudinary)"
              >
                {isUploadingAvatar ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    <Camera className="w-5 h-5 mb-1" />
                    <span className="text-[10px] font-medium">Upload</span>
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            <div className="pt-8">
              <h2 className="text-lg font-bold text-slate-900">{name || staff?.name}</h2>
              <p className="text-xs text-slate-500">
                {staff?.designation || (isAgent ? 'Education Agent' : 'Senior Education Consultant')}
              </p>
            </div>
          </div>
          <ReferralBadge code={staff?.referralNumber || 'AICD000001'} />
        </div>

        {/* Info Grid */}
        <div className="p-6 pt-12 mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] border-b pb-2">
              Contact & Location
            </h3>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="w-4 h-4 text-slate-400" />
                <span className="font-medium">Email:</span> {staff?.email}
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="w-4 h-4 text-slate-400" />
                <span className="font-medium">Phone:</span> {phone || staff?.phone || '+92 300 0000000'}
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <MapPin className="w-4 h-4 text-rose-500" />
                <span className="font-medium">Live Location:</span> {liveLocation || staff?.liveLocation || staff?.office || 'Not configured'}
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <span className="w-4 h-4 text-slate-400 font-bold text-center">HQ</span>
                <span className="font-medium">Base Office:</span> {staff?.office || 'Lahore HQ'} ({staff?.city || 'Lahore'})
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] border-b pb-2">
              Organization Assignment
            </h3>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-slate-700">
                <ShieldCheck className="w-4 h-4 text-slate-400" />
                <span className="font-medium">Role:</span> {isAgent ? 'Education Agent / Partner' : 'Consultant / Staff'}
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <UserIcon className="w-4 h-4 text-slate-400" />
                <span className="font-medium">Account Status:</span>{' '}
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-semibold rounded">
                  {staff?.status || 'Active'}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="font-medium">Joining Date:</span> {staff?.joiningDate || '2023-01-15'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Editing Forms Grid: Personal Info & Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Details Form */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <UserIcon className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Update Profile Details</h2>
          </div>

          {profileSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={staff?.email || ''}
                disabled
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-500 cursor-not-allowed"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Email is bound to your account and cannot be modified.</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 1234567"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Live Location / Current Branch</label>
              <input
                type="text"
                value={liveLocation}
                onChange={(e) => setLiveLocation(e.target.value)}
                placeholder="e.g. Lahore Office, Dubai Desk, Islamabad Branch, Remote"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isSavingProfile ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Profile Changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Lock className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Change Password</h2>
          </div>

          {passwordSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full px-3 py-2 pr-9 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 pr-9 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900"
                required
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSavingPassword}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isSavingPassword ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Update Password</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
