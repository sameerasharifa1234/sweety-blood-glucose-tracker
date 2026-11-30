'use client';

import { useEffect, useState, useRef } from 'react';

import {
  Save,
  UserRound,
  Camera,
  CheckCircle2,
} from 'lucide-react';

import { getUser, saveUser } from '@/lib/storage';
import { userApi } from '@/lib/api';

// ============================================
// PROFILE VIEW COMPONENT
// ============================================

export default function ProfileView() {
  // Profile Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // 1. Load local cache immediately
    const u = getUser();
    setName(u.name);
    setEmail(u.email);
    setAvatar(u.avatar);

    // 2. Fetch fresh profile from backend if available
    userApi.getProfile().then((res) => {
      if (res.success && res.data) {
        setName(res.data.name || u.name);
        setEmail(res.data.email || u.email);
        const resolvedAvatar = res.data.avatar || u.avatar;
        if (resolvedAvatar) {
          setAvatar(resolvedAvatar);
        }
        saveUser({
          name: res.data.name || u.name,
          email: res.data.email || u.email,
          avatar: resolvedAvatar,
        });
      }
    });
  }, []);

  // ============================================
  // ACTION HANDLERS
  // ============================================

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setAvatar(base64);

        // 1. Persist immediately to local storage so navigating to next page preserves image
        saveUser({ name, email, avatar: base64 });

        // 2. Upload to Supabase Storage S3 bucket via backend
        try {
          setUploading(true);
          const uploadRes = await userApi.uploadAvatar(base64, file.type);
          if (uploadRes.success && uploadRes.data?.avatar_url) {
            setAvatar(uploadRes.data.avatar_url);
            saveUser({ name, email, avatar: uploadRes.data.avatar_url });
          }
        } catch (err) {
          console.error('Failed to upload image to Supabase:', err);
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  }

  async function handleSave() {
    saveUser({ name, email, avatar });
    await userApi.updateProfile(name, email);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  // ============================================
  // UI
  // ============================================

  return (
    <>
      {/* Floating Success Pop-Up Notification */}
      {saved && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-emerald-600 px-5 py-3.5 text-white shadow-2xl animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-sm font-bold">Profile Saved Successfully!</p>
            <p className="text-xs text-emerald-100">
              Your profile details & picture have been updated.
            </p>
          </div>
        </div>
      )}

      {/* Hidden File Input for Image Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageChange}
        className="hidden"
      />

      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.6fr]">
        {/* ================================== */}
        {/* PROFILE OVERVIEW PANEL */}
        {/* ================================== */}

        <section className="panel p-6 text-center flex flex-col items-center justify-center">
          <h2 className="mb-6 w-full text-left text-lg font-bold text-ink">
            Profile Overview
          </h2>

          {/* User Avatar with Device Upload Trigger */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="group relative mx-auto flex h-32 w-32 cursor-pointer items-center justify-center rounded-full border-4 border-blue-100 bg-sky-50 text-blue-500 shadow-sm transition-all hover:scale-105 hover:border-blue-300"
            title="Click to choose image from device"
          >
            {avatar ? (
              <img
                src={avatar}
                alt={name}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <UserRound size={66} />
            )}

            {/* Camera Overlay Badge */}
            <div className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-md transition-colors group-hover:bg-blue-700">
              <Camera size={16} />
            </div>
          </div>

          <p className="mt-2 text-xs font-semibold text-blue-600">
            Click image to change photo
          </p>

          <h3 className="mt-4 text-2xl font-bold text-ink">
            {name || 'Your Name'}
          </h3>

          <p className="text-slate-500">{email}</p>
        </section>

        {/* ================================== */}
        {/* EDIT PROFILE PANEL */}
        {/* ================================== */}

        <section className="panel p-6 flex flex-col justify-between">
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-ink">Edit Profile</h2>
              <p className="mt-1 text-sm text-slate-500">
                Update your profile information below.
              </p>
            </div>

            {/* Full Name Field */}
            <label className="mb-5 block text-sm font-semibold text-slate-700">
              Full Name
              <input
                suppressHydrationWarning
                className="field mt-2"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
              />
            </label>

            {/* Email Address Field */}
            <label className="mb-5 block text-sm font-semibold text-slate-700">
              Email Address
              <input
                suppressHydrationWarning
                className="field mt-2"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
              />
            </label>
          </div>

          {/* Form Actions - Cancel removed, only Save Changes */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              suppressHydrationWarning
              onClick={handleSave}
              className="btn-primary flex items-center gap-2 px-6 py-3 font-bold"
            >
              <Save size={18} />
              Save Changes
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
