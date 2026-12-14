import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  Edit3,
  ExternalLink,
  EyeOff,
  FileText,
  GraduationCap,
  Lock,
  Phone,
  Save,
  Send,
  Shield,
  Snowflake,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useWinterSeason } from '../context/WinterSeasonContext';
import {
  ViewableUserProfile,
  formatFirestoreErrorUz,
  removeOwnProfilePhoto,
  saveOwnProfilePhoto,
  updateOwnProfile,
} from '../services/schoolService';
import { validateProfilePhotoFile } from '../services/imageService';
import { ContactVisibility, FIELD_LIMITS, UserAccount } from '../types/school';
import { ProfilePhotoCropModal } from './ProfilePhotoCropModal';

interface ProfilePanelProps {
  currentUserAccount?: UserAccount;
  viewProfile: ViewableUserProfile;
  isOwnProfile: boolean;
  onProfileSaved?: (updated: UserAccount) => void;
  extraStudentContent?: React.ReactNode;
}

const VISIBILITY_LABELS: Record<ContactVisibility, string> = {
  public: 'Barchaga ko‘rinsin',
  staff_only: 'Faqat o‘qituvchi va adminga',
  private: 'Maxfiy (faqat o‘zimga)',
};

const ROLE_LABELS: Record<UserAccount['role'], string> = {
  student: 'O‘quvchi',
  teacher: 'O‘qituvchi',
  admin: 'Administrator',
  inspector: 'Profilaktika inspektori',
  parent: 'Ota-ona',
};

function formatTelegramLink(handle?: string): string | null {
  if (!handle) return null;
  const clean = handle.trim().replace(/^@+/, '');
  if (!clean) return null;
  return clean.startsWith('http://') || clean.startsWith('https://')
    ? clean
    : `https://t.me/${clean}`;
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  currentUserAccount,
  viewProfile,
  isOwnProfile,
  onProfileSaved,
  extraStudentContent,
}) => {
  const { newYearMode, snowEnabled, toggleNewYearMode, toggleSnowEnabled } = useWinterSeason();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [phone, setPhone] = useState(viewProfile.phone || '');
  const [telegram, setTelegram] = useState(viewProfile.telegram || '');
  const [bio, setBio] = useState(viewProfile.bio || '');
  const [photoUrl, setPhotoUrl] = useState(viewProfile.photoUrl || '');
  const [phoneVisibility, setPhoneVisibility] = useState<ContactVisibility>(
    viewProfile.phoneVisibility || 'staff_only'
  );
  const [telegramVisibility, setTelegramVisibility] = useState<ContactVisibility>(
    viewProfile.telegramVisibility || (viewProfile.role === 'teacher' ? 'public' : 'staff_only')
  );
  const [interestsAndClubs, setInterestsAndClubs] = useState(viewProfile.interestsAndClubs || '');
  const [preparingSubjects, setPreparingSubjects] = useState(viewProfile.preparingSubjects || '');
  const [targetUniversity, setTargetUniversity] = useState(viewProfile.targetUniversity || '');
  const [careerInterests, setCareerInterests] = useState(viewProfile.careerInterests || '');

  useEffect(() => {
    setImgError(false);
    if (!isEditing) {
      setPhone(viewProfile.phone || '');
      setTelegram(viewProfile.telegram || '');
      setBio(viewProfile.bio || '');
      setPhotoUrl(viewProfile.photoUrl || '');
      setPhoneVisibility(viewProfile.phoneVisibility || 'staff_only');
      setTelegramVisibility(
        viewProfile.telegramVisibility || (viewProfile.role === 'teacher' ? 'public' : 'staff_only')
      );
      setInterestsAndClubs(viewProfile.interestsAndClubs || '');
      setPreparingSubjects(viewProfile.preparingSubjects || '');
      setTargetUniversity(viewProfile.targetUniversity || '');
      setCareerInterests(viewProfile.careerInterests || '');
    }
  }, [viewProfile, isEditing]);

  const initials =
    `${viewProfile.firstName?.[0] || ''}${viewProfile.lastName?.[0] || ''}`.toUpperCase() || 'ID';
  const activePhotoUrl = isEditing ? photoUrl : viewProfile.photoUrl || '';
  const isStudent = viewProfile.role === 'student';

  const startEdit = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!isOwnProfile) return;
    setNotice(null);
    setPhone(viewProfile.phone || '');
    setTelegram(viewProfile.telegram || '');
    setBio(viewProfile.bio || '');
    setPhotoUrl(viewProfile.photoUrl || '');
    setPhoneVisibility(viewProfile.phoneVisibility || 'staff_only');
    setTelegramVisibility(
      viewProfile.telegramVisibility || (viewProfile.role === 'teacher' ? 'public' : 'staff_only')
    );
    setInterestsAndClubs(viewProfile.interestsAndClubs || '');
    setPreparingSubjects(viewProfile.preparingSubjects || '');
    setTargetUniversity(viewProfile.targetUniversity || '');
    setCareerInterests(viewProfile.careerInterests || '');
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setNotice(null);
    setImgError(false);
    setPhotoUrl(viewProfile.photoUrl || '');
  };

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isOwnProfile) return;
    setNotice(null);
    setCropError(null);
    try {
      validateProfilePhotoFile(file);
      setCropFile(file);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Tanlangan faylni tekshirishda xatolik yuz berdi.',
      });
    }
  };

  const handleSaveCroppedPhoto = async (croppedBlob: Blob) => {
    if (!isOwnProfile || !currentUserAccount) return;
    setUploadingPhoto(true);
    setUploadProgress(5);
    setCropError(null);
    setNotice(null);
    try {
      const updated = await saveOwnProfilePhoto({
        currentProfile: currentUserAccount,
        imageBlob: croppedBlob,
        onProgress: setUploadProgress,
      });
      setPhotoUrl(updated.photoUrl || '');
      setImgError(false);
      setCropFile(null);
      setNotice({
        type: 'success',
        text: 'Profil rasmi muvaffaqiyatli yangilandi',
      });
      onProfileSaved?.(updated);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Profil rasmini yuklashda kutilmagan xatolik yuz berdi.';
      setCropError(message);
      setNotice({ type: 'error', text: message });
    } finally {
      setUploadingPhoto(false);
      setUploadProgress(0);
    }
  };

  const handleRemovePhoto = async () => {
    if (!isOwnProfile) return;
    if (isEditing) {
      setPhotoUrl('');
      setImgError(false);
      return;
    }
    if (!currentUserAccount) return;
    setUploadingPhoto(true);
    setNotice(null);
    try {
      const updated = await removeOwnProfilePhoto(currentUserAccount);
      setPhotoUrl('');
      setImgError(false);
      setNotice({
        type: 'success',
        text: 'Profil rasmi o‘chirildi.',
      });
      onProfileSaved?.(updated);
    } catch (err) {
      setNotice({
        type: 'error',
        text: formatFirestoreErrorUz(err, 'Profil rasmini o‘chirishda xatolik yuz berdi.'),
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing || !isOwnProfile || !currentUserAccount) return;
    setSaving(true);
    setNotice(null);
    try {
      const updated = await updateOwnProfile({
        currentProfile: currentUserAccount,
        phone,
        telegram,
        bio,
        phoneVisibility,
        telegramVisibility,
        photoUrl,
        interestsAndClubs: isStudent ? interestsAndClubs : undefined,
        preparingSubjects: isStudent ? preparingSubjects : undefined,
        targetUniversity: isStudent ? targetUniversity : undefined,
        careerInterests: isStudent ? careerInterests : undefined,
      });
      setIsEditing(false);
      setNotice({
        type: 'success',
        text: 'Profil ma’lumotlaringiz Firebase bazasiga muvaffaqiyatli saqlandi.',
      });
      onProfileSaved?.(updated);
    } catch (err) {
      setNotice({
        type: 'error',
        text: formatFirestoreErrorUz(err, 'Profilni saqlashda xatolik yuz berdi.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const tgUrl = formatTelegramLink(viewProfile.telegram);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (isEditing) {
          void handleSave(e);
        }
      }}
      className="space-y-6"
    >
      {notice && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <X className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Profile Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="h-24 sm:h-28 bg-gradient-to-r from-[#081121] via-[#0A1E3D] to-[#132f5c] relative">
          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#F2BA1D]" />
        </div>

        <div className="px-5 sm:px-7 pb-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 -mt-12 sm:-mt-14">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
              {/* Large Circular Avatar */}
              <div className="relative shrink-0 self-start">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white ring-2 ring-[#F2BA1D]/85 bg-[#0A1E3D] text-[#F2BA1D] flex items-center justify-center text-2xl sm:text-3xl font-extrabold overflow-hidden shadow-md">
                  {activePhotoUrl && !imgError ? (
                    <img
                      src={activePhotoUrl}
                      alt={`${viewProfile.firstName} ${viewProfile.lastName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                {isOwnProfile && (
                  <button
                    type="button"
                    disabled={uploadingPhoto || saving}
                    onClick={() => fileInputRef.current?.click()}
                    title="Rasm yuklash"
                    aria-label="Rasm yuklash"
                    className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#F2BA1D] text-[#0A1E3D] border-2 border-white shadow-md flex items-center justify-center hover:bg-[#e5ad12] disabled:opacity-60"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="pt-1 sm:pb-1 min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold text-[#0A1E3D] tracking-tight">
                  {viewProfile.firstName} {viewProfile.lastName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600 mt-1">
                  <span className="font-semibold text-[#0A1E3D]">
                    {ROLE_LABELS[viewProfile.role]}
                  </span>
                  {viewProfile.className && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800">
                        {viewProfile.className} sinfi
                      </span>
                    </>
                  )}
                  {viewProfile.subject && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800">{viewProfile.subject}</span>
                    </>
                  )}
                  {viewProfile.login && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500">{viewProfile.login}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isOwnProfile && (
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelected}
                  className="hidden"
                />
              )}
              {isOwnProfile ? (
                isEditing ? (
                  <>
                    <button
                      key="profile-edit-upload-btn"
                      type="button"
                      disabled={saving || uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Camera className="w-4 h-4 text-[#0A1E3D]" />
                      {uploadingPhoto ? `Yuklanmoqda (${uploadProgress}%)...` : 'Rasm yuklash'}
                    </button>
                    <button
                      key="profile-edit-cancel-btn"
                      type="button"
                      disabled={saving || uploadingPhoto}
                      onClick={cancelEdit}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                    >
                      <X className="w-4 h-4" />
                      Bekor qilish
                    </button>
                    <button
                      key="profile-edit-save-btn"
                      type="submit"
                      disabled={saving || uploadingPhoto}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F2BA1D] text-[#0A1E3D] text-xs font-bold hover:bg-[#e3ac14] disabled:opacity-50 shadow-xs whitespace-nowrap"
                    >
                      <Save className="w-4 h-4" />
                      {saving ? 'Saqlanmoqda...' : 'Saqlash'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      key="profile-view-upload-btn"
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2BA1D] text-[#0A1E3D] text-xs font-bold hover:bg-[#e5ad12] disabled:opacity-50 shadow-xs whitespace-nowrap"
                    >
                      <Camera className="w-4 h-4" />
                      {uploadingPhoto ? `Yuklanmoqda (${uploadProgress}%)...` : 'Rasm yuklash'}
                    </button>
                    {activePhotoUrl && (
                      <button
                        key="profile-view-remove-btn"
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={handleRemovePhoto}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 disabled:opacity-50 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        O‘chirish
                      </button>
                    )}
                    <button
                      key="profile-view-start-edit-btn"
                      type="button"
                      onClick={startEdit}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#122e59] shadow-xs whitespace-nowrap"
                    >
                      <Edit3 className="w-4 h-4 text-[#F2BA1D]" />
                      Profilni tahrirlash
                    </button>
                  </>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  Ko‘rish rejimi
                </span>
              )}
            </div>
          </div>

          {/* Photo upload info bar while editing */}
          {isEditing && isOwnProfile && (
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                Profil rasmi: JPG, JPEG, PNG yoki WEBP (maksimum 5 MB · doira shaklida kesish)
              </div>
              {photoUrl && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Rasmni o‘chirish
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main 2-column Grid: Locked Identity + Contact & Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Admin-controlled Identity */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#C69214]" />
              Asosiy ma’lumotlar
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Lock className="w-3 h-3" />
              Himoyalangan
            </span>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Ism</dt>
              <dd className="font-semibold text-slate-900">{viewProfile.firstName}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Familiya</dt>
              <dd className="font-semibold text-slate-900">{viewProfile.lastName}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Lavozim / Rol</dt>
              <dd className="font-semibold text-[#0A1E3D]">{ROLE_LABELS[viewProfile.role]}</dd>
            </div>
            {viewProfile.className && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Biriktirilgan sinf</dt>
                <dd className="font-semibold text-slate-900">{viewProfile.className}</dd>
              </div>
            )}
            {viewProfile.subject && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Fan yo‘nalishi</dt>
                <dd className="font-semibold text-slate-900">{viewProfile.subject}</dd>
              </div>
            )}
            {viewProfile.login && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Login</dt>
                <dd className="font-mono-num text-xs font-semibold text-slate-800">
                  {viewProfile.login}
                </dd>
              </div>
            )}
          </dl>

          <p className="text-[11px] text-slate-500 pt-1">
            Ism, familiya va lavozim kabi rasmiy ma’lumotlar faqat maktab administratori tomonidan o‘zgartiriladi.
          </p>
        </div>

        {/* Card 2: Contact & Privacy Controls */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#C69214]" />
            Aloqa ma’lumotlari va maxfiylik
          </h3>

          {isEditing && isOwnProfile ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">Telefon raqami</label>
                  <select
                    value={phoneVisibility}
                    onChange={(e) => setPhoneVisibility(e.target.value as ContactVisibility)}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 bg-slate-50"
                  >
                    <option value="public">{VISIBILITY_LABELS.public}</option>
                    <option value="staff_only">{VISIBILITY_LABELS.staff_only}</option>
                    <option value="private">{VISIBILITY_LABELS.private}</option>
                  </select>
                </div>
                <input
                  type="tel"
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Telegram username
                  </label>
                  <select
                    value={telegramVisibility}
                    onChange={(e) => setTelegramVisibility(e.target.value as ContactVisibility)}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 bg-slate-50"
                  >
                    <option value="public">{VISIBILITY_LABELS.public}</option>
                    <option value="staff_only">{VISIBILITY_LABELS.staff_only}</option>
                    <option value="private">{VISIBILITY_LABELS.private}</option>
                  </select>
                </div>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.telegramMax}
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder="@username"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>
            </div>
          ) : (
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-slate-400" />
                    Telefon raqami
                  </dt>
                  <dd className="font-mono-num font-semibold text-slate-900">
                    {viewProfile.phoneHiddenReason ? (
                      <span className="inline-flex items-center gap-1 text-xs font-normal text-slate-500">
                        <EyeOff className="w-3.5 h-3.5" />
                        {viewProfile.phoneHiddenReason}
                      </span>
                    ) : viewProfile.phone ? (
                      viewProfile.phone
                    ) : (
                      <span className="text-slate-400 font-normal">Kiritilmagan</span>
                    )}
                  </dd>
                </div>
                {isOwnProfile && (
                  <p className="text-[11px] text-slate-500 text-right">
                    Ko‘rinish: {VISIBILITY_LABELS[viewProfile.phoneVisibility]}
                  </p>
                )}
              </div>

              <div className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Send className="w-4 h-4 text-slate-400" />
                    Telegram
                  </dt>
                  <dd className="font-semibold text-slate-900">
                    {viewProfile.telegramHiddenReason ? (
                      <span className="inline-flex items-center gap-1 text-xs font-normal text-slate-500">
                        <EyeOff className="w-3.5 h-3.5" />
                        {viewProfile.telegramHiddenReason}
                      </span>
                    ) : viewProfile.telegram && tgUrl ? (
                      <a
                        href={tgUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#0A1E3D] hover:underline"
                      >
                        <span>{viewProfile.telegram}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-slate-400 font-normal">Kiritilmagan</span>
                    )}
                  </dd>
                </div>
                {isOwnProfile && (
                  <p className="text-[11px] text-slate-500 text-right">
                    Ko‘rinish: {VISIBILITY_LABELS[viewProfile.telegramVisibility]}
                  </p>
                )}
              </div>
            </dl>
          )}
        </div>
      </div>

      {/* Telegram Bot Xabarnomalar Banneri */}
      {isOwnProfile && (
        <div className="bg-gradient-to-r from-[#0A1E3D] via-[#102A54] to-[#0A1E3D] border border-[#1E3A6D] rounded-2xl p-5 sm:p-6 text-white shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#F2BA1D]/15 border border-[#F2BA1D]/40 text-[#F2BA1D] flex items-center justify-center shrink-0">
                <Send className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-white">
                    Maktabimiz Telegram botiga ulanish (@131idum_bot)
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F2BA1D] text-[#0A1E3D]">
                    Tezkor xabarnoma
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                  Baholar, kunlik davomat, dars jadvali o‘zgarishlari va maktab e’lonlarini real vaqtda
                  Telegram orqali qabul qilish uchun rasmiy botga ulaning.
                </p>
              </div>
            </div>
            <a
              href="https://t.me/131idum_bot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2BA1D] hover:bg-[#e5ae14] text-[#0A1E3D] text-xs sm:text-sm font-extrabold transition-colors shrink-0 shadow-xs"
            >
              <Send className="w-4 h-4" />
              <span>@131idum_bot ga ulanish</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Yangi yil va qish mavsumi sozlamalari (har bir foydalanuvchi uchun alohida saqlanadi) */}
      {isOwnProfile && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] flex items-center justify-center shrink-0">
                <Snowflake className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0A1E3D]">
                  Yangi yil va qish mavsumi sozlamalari
                </h3>
                <p className="text-xs text-slate-500">
                  Faqat sizning profilingiz uchun saqlanadi — boshqa foydalanuvchilarga ta’sir qilmaydi
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center self-start sm:self-auto px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                newYearMode
                  ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {newYearMode ? 'Yangi yil rejimi: YOQILGAN' : 'Yangi yil rejimi: O‘CHIRILGAN'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0A1E3D]">Yangi yil rejimi</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Qishki atmosfera, bayramona ikonkalar va qor effekti
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={newYearMode}
                aria-label="Yangi yil rejimini yoqish yoki o‘chirish"
                onClick={toggleNewYearMode}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  newYearMode ? 'bg-[#0A1E3D]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                    newYearMode ? 'translate-x-6 bg-[#F2BA1D]' : 'translate-x-1 bg-white'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0A1E3D]">Qor animatsiyasi</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Orqa fondagi mayin qor yog‘ishini o‘chirish yoki yoqish
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={newYearMode && snowEnabled}
                disabled={!newYearMode}
                aria-label="Qor animatsiyasini yoqish yoki o‘chirish"
                onClick={toggleSnowEnabled}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-45 ${
                  newYearMode && snowEnabled ? 'bg-[#0A1E3D]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                    newYearMode && snowEnabled
                      ? 'translate-x-6 bg-[#F2BA1D]'
                      : 'translate-x-1 bg-white'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Card 3: Bio / O'zi haqida qisqacha ma'lumot */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#C69214]" />
            O‘zi haqida qisqacha ma’lumot
          </h3>
          {isEditing && isOwnProfile && (
            <span className="font-mono-num text-[11px] text-slate-400">
              {bio.length} / {FIELD_LIMITS.bioMax}
            </span>
          )}
        </div>

        {isEditing && isOwnProfile ? (
          <textarea
            rows={4}
            maxLength={FIELD_LIMITS.bioMax}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="O‘zingiz haqingizda qisqacha ma’lumot, tajriba yoki maqsadlaringizni yozing..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
          />
        ) : (
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {viewProfile.bio?.trim()
              ? viewProfile.bio
              : 'Hozircha qisqacha ma’lumot kiritilmagan.'}
          </p>
        )}
      </div>

      {/* Student-only Sections */}
      {isStudent && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#0A1E3D]">
              O‘quvchi qiziqishlari va kelajak rejalari
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              To‘garaklar, qo‘shimcha tayyorgarlik fanlari, universitet va kasb rejalari (ixtiyoriy)
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. Qiziqishlari va qo'shimcha mashg'ulotlari */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C69214] shrink-0" />
                  Qiziqishlari va qo‘shimcha mashg‘ulotlari
                </h4>
                {isEditing && isOwnProfile && (
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {interestsAndClubs.length}/{FIELD_LIMITS.interestsMax}
                  </span>
                )}
              </div>
              {isEditing && isOwnProfile ? (
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.interestsMax}
                  value={interestsAndClubs}
                  onChange={(e) => setInterestsAndClubs(e.target.value)}
                  placeholder="Masalan: Robototexnika to‘garagi, shaxmat klubi, futbol sektsiyasi..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              ) : (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {viewProfile.interestsAndClubs?.trim()
                    ? viewProfile.interestsAndClubs
                    : 'To‘garak va qo‘shimcha mashg‘ulotlar kiritilmagan.'}
                </p>
              )}
            </div>

            {/* 2. Tayyorgarlik ko'rayotgan fanlari */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0A1E3D] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#C69214] shrink-0" />
                  Tayyorgarlik ko‘rayotgan fanlari
                </h4>
                {isEditing && isOwnProfile && (
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {preparingSubjects.length}/{FIELD_LIMITS.preparingSubjectsMax}
                  </span>
                )}
              </div>
              {isEditing && isOwnProfile ? (
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.preparingSubjectsMax}
                  value={preparingSubjects}
                  onChange={(e) => setPreparingSubjects(e.target.value)}
                  placeholder="Masalan: Matematika, Ingliz tili (IELTS), Informatika..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              ) : (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {viewProfile.preparingSubjects?.trim()
                    ? viewProfile.preparingSubjects
                    : 'Qo‘shimcha tayyorgarlik fanlari kiritilmagan.'}
                </p>
              )}
            </div>

            {/* 3. Kelajakdagi maqsadi */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0A1E3D] flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#C69214] shrink-0" />
                  Kelajakdagi maqsadi (Universitet rejasi)
                </h4>
                {isEditing && isOwnProfile && (
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {targetUniversity.length}/{FIELD_LIMITS.targetUniversityMax}
                  </span>
                )}
              </div>
              {isEditing && isOwnProfile ? (
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.targetUniversityMax}
                  value={targetUniversity}
                  onChange={(e) => setTargetUniversity(e.target.value)}
                  placeholder="Masalan: Toshkent axborot texnologiyalari universiteti (TATU)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              ) : (
                <p className="text-sm text-slate-700 leading-relaxed">
                  {viewProfile.targetUniversity?.trim()
                    ? viewProfile.targetUniversity
                    : 'Rejalashtirilgan universitet hali kiritilmagan.'}
                </p>
              )}
            </div>

            {/* 4. Kasbiy qiziqishlari */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#C69214] shrink-0" />
                  Kasbiy qiziqishlari
                </h4>
                {isEditing && isOwnProfile && (
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {careerInterests.length}/{FIELD_LIMITS.careerInterestsMax}
                  </span>
                )}
              </div>
              {isEditing && isOwnProfile ? (
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.careerInterestsMax}
                  value={careerInterests}
                  onChange={(e) => setCareerInterests(e.target.value)}
                  placeholder="Masalan: Dasturiy ta’minot muhandisi, shifokor, arxitektor..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              ) : (
                <p className="text-sm text-slate-700 leading-relaxed">
                  {viewProfile.careerInterests?.trim()
                    ? viewProfile.careerInterests
                    : 'Kelajakdagi kasb tanlovi hali kiritilmagan.'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {extraStudentContent}

      <ProfilePhotoCropModal
        file={cropFile}
        uploading={uploadingPhoto}
        uploadProgress={uploadProgress}
        errorMessage={cropError}
        onCancel={() => {
          if (!uploadingPhoto) {
            setCropFile(null);
            setCropError(null);
          }
        }}
        onSave={handleSaveCroppedPhoto}
      />
    </form>
  );
};
