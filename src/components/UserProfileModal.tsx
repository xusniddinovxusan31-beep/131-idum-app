import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ViewableUserProfile, fetchViewableUserProfile } from '../services/schoolService';
import { UserAccount, UserRole } from '../types/school';
import { ProfilePanel } from './ProfilePanel';

export interface ProfileLookupTarget {
  uid: string;
  fallback?: Partial<UserAccount>;
}

interface UserProfileModalProps {
  viewer: UserAccount;
  target: ProfileLookupTarget | null;
  onClose: () => void;
}

export function toOwnViewableProfile(account: UserAccount): ViewableUserProfile {
  const isStudent = account.role === 'student';
  return {
    uid: account.uid,
    firstName: account.firstName,
    lastName: account.lastName,
    role: account.role,
    login: account.login,
    email: account.email,
    classId: account.classId,
    className: account.className,
    subject: account.subject,
    photoUrl: account.photoUrl || '',
    bio: account.bio || '',
    phone: account.phone || '',
    telegram: account.telegram || '',
    phoneVisibility: account.phoneVisibility || 'staff_only',
    telegramVisibility:
      account.telegramVisibility || (account.role === 'teacher' ? 'public' : 'staff_only'),
    interestsAndClubs: isStudent ? account.interestsAndClubs || '' : undefined,
    preparingSubjects: isStudent ? account.preparingSubjects || '' : undefined,
    targetUniversity: isStudent ? account.targetUniversity || '' : undefined,
    careerInterests: isStudent ? account.careerInterests || '' : undefined,
    isOwnProfile: true,
  };
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ viewer, target, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [loadedProfile, setLoadedProfile] = useState<ViewableUserProfile | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!target) {
      setLoadedProfile(null);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    fetchViewableUserProfile({
      viewerUid: viewer.uid,
      viewerRole: viewer.role as UserRole,
      targetUid: target.uid,
      fallback: target.fallback,
    })
      .then((res) => {
        if (!cancelled) setLoadedProfile(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Profil ma’lumotlarini yuklab bo‘lmadi.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target, viewer.uid, viewer.role]);

  if (!target) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-white border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#0A1E3D]">Foydalanuvchi profili</h3>
            <p className="text-xs text-slate-500">
              {target.uid === viewer.uid
                ? 'Shaxsiy profilingiz'
                : 'Ko‘rish rejimi (ma’lumotlar maxfiylik sozlamasiga ko‘ra ko‘rsatiladi)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-4 border-[#F2BA1D] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium text-slate-500">Profil yuklanmoqda...</p>
            </div>
          ) : errorMsg ? (
            <div className="p-5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
              {errorMsg}
            </div>
          ) : loadedProfile ? (
            <ProfilePanel
              currentUserAccount={loadedProfile.isOwnProfile ? viewer : undefined}
              viewProfile={loadedProfile}
              isOwnProfile={loadedProfile.isOwnProfile}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};
