import { FcGoogle } from 'react-icons/fc';
import { RobloxCheck } from '../components/RobloxCheck';
import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { statusColorClasses } from '../components/PetArtwork';
import { TicketThreadView } from '../components/TicketThreadView';
import {
  formatRelativeOrDate,
  formatShortDate,
  markAllNotificationsRead,
  markNotificationRead,
  updatePrivateContact,
  updateUserProfile,
} from '../lib/firestoreService';
import {
  LIMITS,
  type AppNotification,
  type AppPage,
  type ContactPreference,
  type DashboardTab,
  type PetSubmission,
  type PrivateContact,
  type SupportTicket,
  type UserProfile,
} from '../types';

interface UserDashboardPageProps {
  user: User | null;
  profile: UserProfile | null;
  contact: PrivateContact | null;
  submissions: PetSubmission[];
  tickets: SupportTicket[];
  notifications: AppNotification[];
  loading: boolean;
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  selectedTicketId: string | null;
  onSelectTicketId: (id: string | null) => void;
  onRefresh: () => void;
  onSignIn: () => void;
  onNavigate: (page: AppPage) => void;
  onProfileSaved: (displayName: string, robloxUsername: string, bio: string) => void;
  onContactSaved: (next: PrivateContact) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

const TABS: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'requests', label: 'My Requests', icon: FileText },
  { id: 'tickets', label: 'My Tickets', icon: MessageSquare },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'My Profile', icon: UserIcon },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  user,
  profile,
  contact,
  submissions,
  tickets,
  notifications,
  loading,
  activeTab,
  onTabChange,
  selectedTicketId,
  onSelectTicketId,
  onRefresh,
  onSignIn,
  onNavigate,
  onProfileSaved,
  onContactSaved,
  onNotify,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [robloxUsername, setRobloxUsername] = useState(profile?.robloxUsername || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [email, setEmail] = useState(contact?.email || user?.email || '');
  const [notifyByEmail, setNotifyByEmail] = useState(contact?.notifyByEmail ?? true);
  const [notifyByTicket, setNotifyByTicket] = useState(contact?.notifyByTicket ?? true);
  const [preferredContact, setPreferredContact] = useState<ContactPreference>(
    contact?.preferredContact || 'both',
  );
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
    setRobloxUsername(profile?.robloxUsername || '');
    setBio(profile?.bio || '');
  }, [profile]);

  useEffect(() => {
    setEmail(contact?.email || user?.email || '');
    setNotifyByEmail(contact?.notifyByEmail ?? true);
    setNotifyByTicket(contact?.notifyByTicket ?? true);
    setPreferredContact(contact?.preferredContact || 'both');
  }, [contact, user?.email]);

  if (!user || !profile) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
          <UserIcon className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-slate-900">
          Sign in to view your dashboard
        </h1>
        <button
          type="button"
          onClick={onSignIn}
          className="rounded-lg bg-[#2563eb] px-7 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors inline-flex items-center justify-center gap-2"
        >
          <FcGoogle className="w-4 h-4 shrink-0 bg-white rounded-full" aria-hidden /> Sign In with Google
        </button>
      </div>
    );
  }

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;
  const openTicketObj = selectedTicketId
    ? tickets.find((t) => t.id === selectedTicketId) || null
    : null;

  const openTicketCount = tickets.filter((t) => t.status !== 'Closed' && t.status !== 'Resolved').length;
  const totalSubmittedPets = submissions.reduce((sum, s) => sum + (s.totalPets || 0), 0);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      onNotify('error', 'Display name required', 'Please enter a display name.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile(user.uid, { displayName, robloxUsername, bio });
      onProfileSaved(displayName.trim(), robloxUsername.trim(), bio.trim());
      onNotify('success', 'Profile saved', 'Your profile details are updated.');
    } catch (err) {
      onNotify('error', 'Could not save profile', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (notifyByEmail && !email.includes('@')) {
      onNotify('error', 'Valid email required', 'Enter an email address to enable email updates.');
      return;
    }
    setSavingSettings(true);
    try {
      await updatePrivateContact(user.uid, {
        email,
        notifyByEmail,
        notifyByTicket,
        preferredContact,
      });
      onContactSaved({
        uid: user.uid,
        email: email.trim(),
        notifyByEmail,
        notifyByTicket,
        preferredContact,
      });
      onNotify('success', 'Settings saved', 'Your private contact preferences are updated.');
    } catch (err) {
      onNotify('error', 'Could not save settings', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleNotificationClick = async (n: AppNotification) => {
    if (!n.isRead) {
      await markNotificationRead(n.id).catch(() => {});
      onRefresh();
    }
    if (n.referenceId && tickets.some((t) => t.id === n.referenceId)) {
      onTabChange('tickets');
      onSelectTicketId(n.referenceId);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 break-words">
            Welcome back, {profile.displayName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('sell')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Pet Submission
        </button>
      </div>

      {/* Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const showBadge = tab.id === 'notifications' && unreadNotifications > 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onTabChange(tab.id);
                  if (tab.id !== 'tickets') onSelectTicketId(null);
                }}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-blue-50 text-[#2563eb]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </span>
                {showBadge && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-lg bg-yellow-400 text-slate-900 text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 min-w-0">
          {activeTab === 'tickets' && openTicketObj ? (
            <TicketThreadView
              ticket={openTicketObj}
              user={user}
              profile={profile}
              isAdminMode={false}
              onBack={() => onSelectTicketId(null)}
              onTicketUpdated={onRefresh}
              onNotify={onNotify}
            />
          ) : activeTab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                <div className="rounded-2xl sm:rounded-3xl border border-slate-100 bg-[#eff6ff]/60 p-3 sm:p-6">
                  <p className="text-xs font-semibold text-slate-600">Total Requests</p>
                  <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                    {submissions.length}
                  </p>
                </div>
                <div className="rounded-2xl sm:rounded-3xl border border-slate-100 bg-[#eff6ff]/70 p-3 sm:p-6">
                  <p className="text-xs font-semibold text-slate-600">Open Tickets</p>
                  <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                    {openTicketCount}
                  </p>
                </div>
                <div className="rounded-2xl sm:rounded-3xl border border-slate-100 bg-[#fefce8]/70 p-3 sm:p-6">
                  <p className="text-xs font-semibold text-slate-600">Submitted Pets</p>
                  <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                    {totalSubmittedPets}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-slate-900">Recent Requests</h2>
                  <button
                    type="button"
                    onClick={() => onTabChange('requests')}
                    className="text-xs font-semibold text-[#2563eb] hover:underline"
                  >
                    View all
                  </button>
                </div>
                {loading ? (
                  <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
                ) : submissions.length === 0 ? (
                  <div className="text-center py-8 space-y-3">
                    <p className="text-sm text-slate-600">You haven&apos;t submitted any pets yet.</p>
                    <button
                      type="button"
                      onClick={() => onNavigate('sell')}
                      className="rounded-lg bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                    >
                      Sell Your Pets
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {submissions.slice(0, 4).map((sub) => (
                      <div key={sub.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            {sub.requestNumber}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {formatShortDate(sub.createdAt)} · {sub.totalPets}{' '}
                            {sub.totalPets === 1 ? 'pet' : 'pets'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1 rounded-lg text-xs font-semibold border ${statusColorClasses(sub.status)}`}>
                            {sub.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onTabChange('tickets');
                              onSelectTicketId(sub.ticketId);
                            }}
                            className="text-xs font-semibold text-[#2563eb] hover:underline whitespace-nowrap"
                          >
                            Open Ticket →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'requests' ? (
            <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100">
                <h2 className="font-display text-xl font-bold text-slate-900">My Requests</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every pet submission linked to its private support ticket.
                </p>
              </div>
              {loading ? (
                <div className="p-6 space-y-3">
                  <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                  <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                </div>
              ) : submissions.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-sm text-slate-600">No pet submissions yet.</p>
                  <button
                    type="button"
                    onClick={() => onNavigate('sell')}
                    className="rounded-lg bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                  >
                    Start First Submission
                  </button>
                </div>
              ) : (
                <>
                <ul className="md:hidden divide-y divide-slate-100">
                  {submissions.map((sub) => (
                    <li key={sub.id} className="px-4 py-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums break-all">{sub.requestNumber}</p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {formatShortDate(sub.createdAt)} · {sub.totalPets} pets · {formatRelativeOrDate(sub.updatedAt)}
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${statusColorClasses(sub.status)}`}>
                          {sub.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onTabChange('tickets');
                          onSelectTicketId(sub.ticketId);
                        }}
                        className="w-full rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-2 text-xs font-semibold text-[#2563eb] hover:bg-[#2563eb] hover:text-white transition-colors"
                      >
                        Open Request
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-3.5">Request ID</th>
                        <th className="px-4 py-3.5">Date</th>
                        <th className="px-4 py-3.5 text-right">Pets</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Last Update</th>
                        <th className="px-6 py-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {submissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-4 font-mono font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                            {sub.requestNumber}
                          </td>
                          <td className="px-4 py-4 text-slate-600 whitespace-nowrap">
                            {formatShortDate(sub.createdAt)}
                          </td>
                          <td className="px-4 py-4 text-right text-slate-800 font-semibold tabular-nums">
                            {sub.totalPets}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusColorClasses(sub.status)}`}>
                              {sub.status}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-slate-500 text-xs whitespace-nowrap">
                            {formatRelativeOrDate(sub.updatedAt)}
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                onTabChange('tickets');
                                onSelectTicketId(sub.ticketId);
                              }}
                              className="rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-1.5 text-xs font-semibold text-[#2563eb] hover:bg-[#2563eb] hover:text-white transition-colors"
                            >
                              Open Request
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
            </div>
          ) : activeTab === 'tickets' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900">My Support Tickets</h2>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="text-xs font-semibold text-slate-500 hover:text-[#2563eb]"
                >
                  Refresh
                </button>
              </div>
              {loading ? (
                <div className="h-32 rounded-3xl bg-slate-100 animate-pulse" />
              ) : tickets.length === 0 ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-3">
                  <p className="text-sm text-slate-600">
                    No support tickets yet. Submit your pets to automatically open a ticket.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('sell')}
                    className="rounded-lg bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                  >
                    Sell Your Pets
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {tickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTicketId(t.id)}
                      className="w-full text-left rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-[#2563eb] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                          <span className="font-mono font-semibold text-[#2563eb]">{t.ticketNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{t.requestNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeOrDate(t.updatedAt)}</span>
                          {t.unreadByUser && (
                            <span className="px-2 py-0.5 rounded-lg bg-yellow-400 text-slate-900 text-[10px] font-bold">
                              New Reply
                            </span>
                          )}
                        </div>
                        <p className="font-display text-base sm:text-lg font-semibold text-slate-900 line-clamp-2 sm:truncate break-words">
                          {t.subject}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{t.lastMessagePreview}</p>
                      </div>
                      <span className={`self-start sm:self-auto px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${statusColorClasses(t.status)}`}>
                        {t.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'notifications' ? (
            <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">Notifications</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {unreadNotifications} unread
                  </p>
                </div>
                {unreadNotifications > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await markAllNotificationsRead(notifications);
                      onRefresh();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark All Read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  You&apos;re all caught up! Notifications will appear here when your requests or
                  tickets update.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        className={`w-full text-left px-6 py-4 hover:bg-slate-50 transition-colors flex items-start justify-between gap-4 ${
                          !n.isRead ? 'bg-blue-50/40' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {formatRelativeOrDate(n.createdAt)}
                          </p>
                        </div>
                        {!n.isRead && (
                          <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-yellow-400 text-slate-900 shrink-0" aria-label="Unread" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : activeTab === 'profile' ? (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 max-w-2xl"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">My Profile</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Keep your display name and public Roblox username up to date.
                </p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.DISPLAY_NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-1.5">
                  Public Roblox Username
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.ROBLOX_USERNAME_MAX}
                  value={robloxUsername}
                  onChange={(e) => setRobloxUsername(e.target.value)}
                  placeholder="Optional public handle"
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              <RobloxCheck username={robloxUsername} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-1.5">
                  Short Bio (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={LIMITS.BIO_MAX}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Favorite Adopt Me pets or preferred trading times…"
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors disabled:opacity-50"
              >
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 max-w-2xl"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Private Contact Settings
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Stored privately and accessible only to you and verified administrators.
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-start gap-2.5 text-xs text-slate-700">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  We never request Roblox passwords, verification codes, or browser cookies.
                </span>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-1.5">
                  Notification Email
                </label>
                <input
                  type="email"
                  maxLength={LIMITS.EMAIL_MAX}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-1.5">
                  Preferred Update Channel
                </label>
                <select
                  value={preferredContact}
                  onChange={(e) => setPreferredContact(e.target.value as ContactPreference)}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 bg-white"
                >
                  <option value="both">Website Ticket &amp; Email</option>
                  <option value="ticket">Website Support Ticket Only</option>
                  <option value="email">Email Notifications</option>
                </select>
              </div>
              <div className="space-y-3 pt-1">
                <label className="flex items-center justify-between gap-4 text-sm text-slate-700 cursor-pointer">
                  <span>In-app support ticket notifications</span>
                  <input
                    type="checkbox"
                    checked={notifyByTicket}
                    onChange={(e) => setNotifyByTicket(e.target.checked)}
                    className="w-4 h-4 accent-[#2563eb]"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 text-sm text-slate-700 cursor-pointer">
                  <span>Allow email updates for ticket changes</span>
                  <input
                    type="checkbox"
                    checked={notifyByEmail}
                    onChange={(e) => setNotifyByEmail(e.target.checked)}
                    className="w-4 h-4 accent-[#2563eb]"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors disabled:opacity-50"
              >
                {savingSettings ? 'Saving…' : 'Save Settings'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
