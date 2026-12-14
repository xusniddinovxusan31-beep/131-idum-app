import React, { useEffect, useState } from 'react';
import { Bell, LogOut, Menu, MessageCircle, Shield, Snowflake, Sparkles, X } from 'lucide-react';
import { useWinterSeason } from '../context/WinterSeasonContext';
import { UserAccount } from '../types/school';

const CREST_IMAGE = '/logo-131idum.svg';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface LayoutProps {
  profile: UserAccount;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onSignOut: () => void;
  unreadNotificationsCount?: number;
  onNotificationBellClick?: () => void;
  unreadChatCount?: number;
  onChatClick?: () => void;
  isChatActive?: boolean;
  pageTitleOverride?: string;
  onProfileClick?: () => void;
  themeVariant?: 'default' | 'student' | 'teacher' | 'parent';
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  profile,
  navItems,
  activeTab,
  onSelectTab,
  onSignOut,
  unreadNotificationsCount = 0,
  onNotificationBellClick,
  unreadChatCount = 0,
  onChatClick,
  isChatActive = false,
  pageTitleOverride,
  onProfileClick,
  themeVariant = 'default',
  children,
}) => {
  const { newYearMode, toggleNewYearMode } = useWinterSeason();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const isStudentTheme =
    themeVariant === 'student' || themeVariant === 'teacher' || themeVariant === 'parent';
  const portalSubtitle =
    themeVariant === 'teacher'
      ? 'O‘qituvchi raqamli kabineti'
      : themeVariant === 'student'
        ? 'O‘quvchi raqamli kabineti'
        : themeVariant === 'parent'
          ? 'Ota-onalar kabineti'
          : 'Maktab boshqaruv tizimi';

  useEffect(() => {
    setAvatarImgError(false);
  }, [profile.photoUrl]);

  const roleLabel =
    profile.role === 'admin'
      ? 'Administrator'
      : profile.role === 'teacher'
        ? "O‘qituvchi"
        : profile.role === 'inspector'
          ? 'Profilaktika inspektori'
          : profile.role === 'parent'
            ? `Ota-ona${profile.childClassName ? ` · ${profile.childClassName}` : ''}`
            : `O‘quvchi · ${profile.className || ''}`;

  const initials = `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase() || 'ID';

  const activeNav = navItems.find((n) => n.id === activeTab);

  const renderSidebarContent = () => (
    <div
      className={`flex flex-col h-full text-slate-100 select-none ${
        isStudentTheme ? 'bg-[#0A1E3D]' : 'bg-[#081121]'
      }`}
    >
      {/* Brand Block */}
      <div
        className={`px-5 py-5 border-b flex items-center gap-3.5 ${
          isStudentTheme ? 'border-white/10' : 'border-white/10'
        }`}
      >
        <img
          src={CREST_IMAGE}
          alt="131-IDUM"
          referrerPolicy="no-referrer"
          className="w-11 h-11 object-contain shrink-0"
        />
        <div className="min-w-0">
          <p className="text-base font-bold text-white tracking-tight truncate flex items-center gap-1.5">
            <span>131-IDUM</span>
            {newYearMode && <Snowflake className="w-3.5 h-3.5 text-[#F2BA1D] shrink-0" />}
          </p>
          <p className="text-xs font-medium text-[#F2BA1D] truncate">{portalSubtitle}</p>
        </div>
      </div>

      {/* Role Context Chip */}
      {!isStudentTheme && (
        <div className="px-4 pt-4 pb-2">
          <div className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400 leading-none">Kabinet turi</p>
              <p className="text-xs font-semibold text-white truncate mt-1">{roleLabel}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className={`flex-1 px-3.5 ${isStudentTheme ? 'py-5 space-y-1.5' : 'py-3 space-y-1'} overflow-y-auto`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          const isSignOutItem = isStudentTheme && item.id === 'logout';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (isSignOutItem) {
                  onSignOut();
                } else {
                  onSelectTab(item.id);
                }
              }}
              className={`group w-full flex items-center justify-between gap-2.5 px-3.5 ${
                isStudentTheme ? 'py-3 rounded-xl text-[14px]' : 'py-2.5 rounded-lg text-sm'
              } font-medium transition-all text-left ${
                isSignOutItem
                  ? 'mt-4 text-slate-300 hover:bg-red-500/15 hover:text-red-200 border-t border-white/10 pt-3.5 rounded-t-none'
                  : isActive
                    ? isStudentTheme
                      ? 'bg-[#F2BA1D] text-[#0A1E3D] font-bold shadow-sm'
                      : 'bg-blue-600 text-white shadow-sm'
                    : isStudentTheme
                      ? 'text-slate-200/90 hover:bg-white/[0.08] hover:text-white'
                      : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="relative shrink-0 inline-flex items-center justify-center">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isSignOutItem
                        ? 'text-slate-400 group-hover:text-red-300'
                        : isActive
                          ? isStudentTheme
                            ? 'text-[#0A1E3D]'
                            : 'text-white'
                          : isStudentTheme
                            ? 'text-slate-300/80 group-hover:text-[#F2BA1D]'
                            : 'text-slate-400 group-hover:text-amber-300'
                    }`}
                  />
                  {newYearMode && !isSignOutItem && isActive && (
                    <Sparkles
                      aria-hidden="true"
                      className={`absolute -top-1.5 -right-1.5 w-2.5 h-2.5 ${
                        isStudentTheme ? 'text-[#0A1E3D]' : 'text-[#F2BA1D]'
                      }`}
                    />
                  )}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span
                  className={`font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                    isActive
                      ? isStudentTheme
                        ? 'bg-[#0A1E3D]/15 text-[#0A1E3D]'
                        : 'bg-white/20 text-white'
                      : 'bg-amber-500/20 text-[#F2BA1D]'
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      {isStudentTheme ? (
        <div className="p-4 border-t border-white/10 bg-[#07162E] space-y-2.5">
          <button
            type="button"
            onClick={toggleNewYearMode}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-[11px] font-semibold text-slate-200 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Snowflake className={`w-3.5 h-3.5 shrink-0 ${newYearMode ? 'text-[#F2BA1D]' : 'text-slate-400'}`} />
              <span className="truncate">Yangi yil rejimi</span>
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${newYearMode ? 'bg-[#F2BA1D] text-[#0A1E3D]' : 'bg-white/10 text-slate-300'}`}>
              {newYearMode ? 'ON' : 'OFF'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onProfileClick?.();
            }}
            className="w-full flex items-center gap-3 p-1.5 -m-1.5 rounded-xl hover:bg-white/[0.08] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#F2BA1D] text-[#0A1E3D] text-xs font-extrabold flex items-center justify-center shrink-0 overflow-hidden">
              {profile.photoUrl && !avatarImgError ? (
                <img
                  src={profile.photoUrl}
                  alt={`${profile.firstName} ${profile.lastName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {profile.firstName} {profile.lastName}
              </p>
              <p className="text-[11px] text-slate-300 truncate">{roleLabel}</p>
            </div>
          </button>
        </div>
      ) : (
        <div className="p-3.5 border-t border-white/10 space-y-2.5 bg-[#060D1A]">
          <button
            type="button"
            onClick={toggleNewYearMode}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-[11px] font-semibold text-slate-200 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Snowflake className={`w-3.5 h-3.5 shrink-0 ${newYearMode ? 'text-[#F2BA1D]' : 'text-slate-400'}`} />
              <span className="truncate">Yangi yil rejimi</span>
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${newYearMode ? 'bg-[#F2BA1D] text-[#0A1E3D]' : 'bg-white/10 text-slate-300'}`}>
              {newYearMode ? 'ON' : 'OFF'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onProfileClick?.();
            }}
            className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg hover:bg-white/[0.07] transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
              {profile.photoUrl && !avatarImgError ? (
                <img
                  src={profile.photoUrl}
                  alt={`${profile.firstName} ${profile.lastName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {profile.firstName} {profile.lastName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{profile.login || roleLabel}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:bg-red-500/15 hover:text-red-200 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Tizimdan chiqish</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row ${
        isStudentTheme ? 'bg-[#F8FAFC]' : 'bg-[#F1F5F9]'
      }`}
    >
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r ${
          isStudentTheme ? 'w-68 border-[#0A1E3D]' : 'w-68 border-slate-800'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[84vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Menyuni yopish"
              className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header
          className={`sticky top-0 z-30 bg-white border-b border-slate-200/80 px-4 sm:px-7 ${
            isStudentTheme ? 'h-16' : 'h-15'
          } flex items-center justify-between gap-4`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menyuni ochish"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 font-medium hidden sm:inline whitespace-nowrap">
                131-IDUM
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1
                className={`font-bold truncate ${
                  isStudentTheme ? 'text-lg sm:text-xl text-[#0A1E3D]' : 'text-base sm:text-lg text-slate-900'
                }`}
              >
                {pageTitleOverride || activeNav?.label || 'Bosh sahifa'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onNotificationBellClick && (
              <button
                type="button"
                onClick={onNotificationBellClick}
                className={`relative inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  isStudentTheme
                    ? 'border-slate-200 bg-white text-[#0A1E3D] hover:bg-slate-50 shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="relative inline-flex">
                  <Bell className={`w-4 h-4 ${isStudentTheme ? 'text-[#C69214]' : 'text-blue-700'}`} />
                  {newYearMode && (
                    <Sparkles className="w-2.5 h-2.5 text-[#F2BA1D] -ml-1 -mt-1" aria-hidden="true" />
                  )}
                </span>
                <span className="hidden sm:inline">Bildirishnomalar</span>
                {unreadNotificationsCount > 0 && (
                  <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-red-600 text-white">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            )}

            {onChatClick && (
              <button
                type="button"
                onClick={onChatClick}
                className={`relative inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  isChatActive
                    ? isStudentTheme
                      ? 'border-[#0A1E3D] bg-[#0A1E3D] text-[#F2BA1D] shadow-xs'
                      : 'border-blue-600 bg-blue-600 text-white shadow-xs'
                    : isStudentTheme
                      ? 'border-slate-200 bg-white text-[#0A1E3D] hover:bg-slate-50 shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <MessageCircle
                  className={`w-4 h-4 ${
                    isChatActive
                      ? isStudentTheme
                        ? 'text-[#F2BA1D]'
                        : 'text-white'
                      : isStudentTheme
                        ? 'text-[#0A1E3D]'
                        : 'text-blue-700'
                  }`}
                />
                <span className="hidden sm:inline">Chat</span>
                {unreadChatCount > 0 && (
                  <span
                    className={`font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded ${
                      isChatActive
                        ? 'bg-[#F2BA1D] text-[#0A1E3D]'
                        : 'bg-[#0A1E3D] text-[#F2BA1D]'
                    }`}
                  >
                    {unreadChatCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onProfileClick?.()}
              title="Profilni ochish"
              className="flex items-center gap-2.5 pl-3 border-l border-slate-200 whitespace-nowrap rounded-lg py-1 pr-1.5 hover:bg-slate-50 transition-colors text-left"
            >
              <div
                className={`w-8 h-8 rounded-xl text-xs font-bold flex items-center justify-center overflow-hidden shrink-0 ${
                  isStudentTheme ? 'bg-[#0A1E3D] text-[#F2BA1D]' : 'bg-[#081121] text-white'
                }`}
              >
                {profile.photoUrl && !avatarImgError ? (
                  <img
                    src={profile.photoUrl}
                    alt={`${profile.firstName} ${profile.lastName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-bold text-slate-900">
                  {profile.firstName} {profile.lastName}
                </p>
                <p className="text-[11px] text-slate-500">{roleLabel}</p>
              </div>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
