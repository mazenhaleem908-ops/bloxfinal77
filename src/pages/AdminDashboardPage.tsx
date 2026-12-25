import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Database,
  FileText,
  Inbox,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { PetArtwork, rarityTextClass, statusColorClasses } from '../components/PetArtwork';
import { TicketThreadView } from '../components/TicketThreadView';
import { AdminPricingTab } from '../components/admin/AdminPricingTab';
import { AdminInventoryTab } from '../components/admin/AdminInventoryTab';
import { AdminCustomersTab } from '../components/admin/AdminCustomersTab';
import {
  deleteCatalogPet,
  fetchAdminDashboardData,
  fetchPrivateInventory,
  formatRelativeOrDate,
  formatShortDate,
  importSubmissionToInventory,
  saveCatalogPet,
  seedCatalogToFirestore,
  updateTicketAdminFields,
} from '../lib/firestoreService';
import {
  ALL_RARITIES,
  ALL_STATUSES,
  type AccentColor,
  type ActivityLog,
  type AdminTab,
  type InventoryItem,
  type PetCatalogItem,
  type PetCategory,
  type PetRarity,
  type PetSubmission,
  type SupportTicket,
  type TicketStatus,
  type UserProfile,
} from '../types';

interface AdminDashboardPageProps {
  user: User;
  profile: UserProfile;
  pets: PetCatalogItem[];
  categories: PetCategory[];
  catalogFromDb: boolean;
  onRefreshCatalog: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

const INBOX_FILTERS = [
  'All',
  'New',
  'Open',
  'Waiting for Customer',
  'Resolved',
  'Closed',
] as const;

const SVG_OPTIONS = [
  'dragon',
  'bat',
  'unicorn',
  'fox',
  'owl',
  'bird',
  'turtle',
  'cow',
  'pig',
  'bear',
  'hedgehog',
  'penguin',
  'frog',
  'cat',
  'dog',
];

const ACCENT_OPTIONS: AccentColor[] = ['purple', 'pink', 'blue', 'yellow', 'mint'];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  user,
  profile,
  pets,
  categories,
  catalogFromDb,
  onRefreshCatalog,
  onNotify,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [submissions, setSubmissions] = useState<PetSubmission[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [importingId, setImportingId] = useState<string | null>(null);

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Request filters
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatus, setReqStatus] = useState<TicketStatus | 'All'>('All');
  const [reqDateFilter, setReqDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');

  // Ticket inbox filter
  const [inboxFilter, setInboxFilter] = useState<(typeof INBOX_FILTERS)[number]>('All');
  const [inboxSearch, setInboxSearch] = useState('');

  // Pet editor modal
  const [petFormOpen, setPetFormOpen] = useState(false);
  const [editingPetId, setEditingPetId] = useState<string | null>(null);
  const [petName, setPetName] = useState('');
  const [petRarity, setPetRarity] = useState<PetRarity>('Legendary');
  const [petCategoryId, setPetCategoryId] = useState(categories[0]?.id || 'cat_dragons');
  const [petImageUrl, setPetImageUrl] = useState('');
  const [petSvgKey, setPetSvgKey] = useState('dragon');
  const [petAccent, setPetAccent] = useState<AccentColor>('purple');
  const [petPopular, setPetPopular] = useState(false);
  const [petActive, setPetActive] = useState(true);
  const [savingPet, setSavingPet] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadInventory = async () => {
    try {
      const items = await fetchPrivateInventory();
      setInventory(items);
    } catch {
      // Non-blocking if rules are still updating
    }
  };

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [data, inv] = await Promise.all([
        fetchAdminDashboardData(),
        fetchPrivateInventory().catch(() => [] as InventoryItem[]),
      ]);
      setProfiles(data.profiles);
      setSubmissions(data.submissions);
      setTickets(data.tickets);
      setLogs(data.logs);
      setInventory(inv);
    } catch (err) {
      onNotify(
        'error',
        'Could not load admin data',
        err instanceof Error ? err.message : 'Verify your admin permissions.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const kpis = useMemo(() => {
    const newSubs = submissions.filter((s) => s.status === 'New').length;
    const openTkts = tickets.filter((t) => t.status !== 'Closed' && t.status !== 'Resolved').length;
    const pendingReviews = tickets.filter(
      (t) => t.status === 'Under Review' || t.status === 'Waiting for Customer',
    ).length;
    const resolvedTkts = tickets.filter((t) => t.status === 'Resolved').length;
    const totalPets = submissions.reduce((sum, s) => sum + (s.totalPets || 0), 0);
    const unreadAdmin = tickets.filter((t) => t.unreadByAdmin).length;
    return {
      totalUsers: profiles.length,
      newSubs,
      openTkts,
      pendingReviews,
      resolvedTkts,
      totalPets,
      unreadAdmin,
    };
  }, [profiles, submissions, tickets]);

  const statusChartData = useMemo(() => {
    return ALL_STATUSES.map((st) => ({
      name: st === 'Waiting for Customer' ? 'Waiting' : st === 'Under Review' ? 'Review' : st === 'In Discussion' ? 'Discussion' : st,
      count: tickets.filter((t) => t.status === st).length,
    }));
  }, [tickets]);

  const filteredRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    const now = Date.now();
    return submissions.filter((sub) => {
      if (reqStatus !== 'All' && sub.status !== reqStatus) return false;
      if (
        q &&
        !sub.requestNumber.toLowerCase().includes(q) &&
        !sub.ownerName.toLowerCase().includes(q) &&
        !sub.robloxUsername.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (reqDateFilter !== 'all' && sub.createdAt?.toMillis) {
        const ms = sub.createdAt.toMillis();
        const ageHours = (now - ms) / (1000 * 60 * 60);
        if (reqDateFilter === 'today' && ageHours > 24) return false;
        if (reqDateFilter === '7d' && ageHours > 24 * 7) return false;
        if (reqDateFilter === '30d' && ageHours > 24 * 30) return false;
      }
      return true;
    });
  }, [submissions, reqSearch, reqStatus, reqDateFilter]);

  const filteredTickets = useMemo(() => {
    const q = inboxSearch.trim().toLowerCase();
    return tickets.filter((t) => {
      if (inboxFilter === 'New' && t.status !== 'New') return false;
      if (
        inboxFilter === 'Open' &&
        (t.status === 'Resolved' || t.status === 'Closed')
      ) {
        return false;
      }
      if (inboxFilter === 'Waiting for Customer' && t.status !== 'Waiting for Customer') {
        return false;
      }
      if (inboxFilter === 'Resolved' && t.status !== 'Resolved') return false;
      if (inboxFilter === 'Closed' && t.status !== 'Closed') return false;
      if (
        q &&
        !t.ticketNumber.toLowerCase().includes(q) &&
        !t.requestNumber.toLowerCase().includes(q) &&
        !t.ownerName.toLowerCase().includes(q) &&
        !t.robloxUsername.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tickets, inboxFilter, inboxSearch]);

  const openTicket = selectedTicketId
    ? tickets.find((t) => t.id === selectedTicketId) || null
    : null;

  const openCreatePet = () => {
    setEditingPetId(null);
    setPetName('');
    setPetRarity('Legendary');
    setPetCategoryId(categories[0]?.id || 'cat_dragons');
    setPetImageUrl('');
    setPetSvgKey('dragon');
    setPetAccent('purple');
    setPetPopular(false);
    setPetActive(true);
    setPetFormOpen(true);
  };

  const openEditPet = (pet: PetCatalogItem) => {
    setEditingPetId(pet.id);
    setPetName(pet.name);
    setPetRarity(pet.rarity);
    setPetCategoryId(pet.categoryId);
    setPetImageUrl(pet.imageUrl || '');
    setPetSvgKey(pet.svgKey || 'cat');
    setPetAccent(pet.accentColor);
    setPetPopular(pet.isPopular);
    setPetActive(pet.active);
    setPetFormOpen(true);
  };

  const handleSavePet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petName.trim()) {
      onNotify('error', 'Pet name required', 'Please enter a name for the pet.');
      return;
    }
    setSavingPet(true);
    try {
      await saveCatalogPet(
        {
          name: petName.trim(),
          rarity: petRarity,
          categoryId: petCategoryId,
          imageUrl: petImageUrl.trim(),
          svgKey: petSvgKey,
          accentColor: petAccent,
          availableAttributes: ['Normal', 'Fly', 'Ride', 'Fly Ride', 'Neon', 'Mega Neon'],
          isPopular: petPopular,
          active: petActive,
        },
        editingPetId,
        user.uid,
        profile.displayName || 'Admin',
      );
      setPetFormOpen(false);
      onRefreshCatalog();
      loadAdminData();
      onNotify('success', editingPetId ? 'Pet updated' : 'Pet added', petName.trim());
    } catch (err) {
      onNotify('error', 'Could not save pet', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingPet(false);
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedCatalogToFirestore(user.uid, profile.displayName || 'Admin');
      onRefreshCatalog();
      loadAdminData();
      onNotify('success', 'Catalog initialized', 'All default categories and pets are now stored in Firestore.');
    } catch (err) {
      onNotify('error', 'Could not initialize catalog', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSeeding(false);
    }
  };

  const handleQuickStatusUpdate = async (sub: PetSubmission, nextStatus: TicketStatus) => {
    const linkedTicket = tickets.find((t) => t.id === sub.ticketId);
    if (!linkedTicket) return;
    try {
      await updateTicketAdminFields({
        ticket: linkedTicket,
        adminId: user.uid,
        adminName: profile.displayName || 'Admin',
        status: nextStatus,
      });
      loadAdminData();
      onNotify('success', 'Status updated', `${sub.requestNumber} → ${nextStatus}`);
    } catch (err) {
      onNotify('error', 'Could not update status', err instanceof Error ? err.message : 'Try again.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2563eb] mb-1">
            <Shield className="w-4 h-4" />
            Administration Center
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            Bloxistar Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={loadAdminData}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-full w-fit max-w-full overflow-x-auto">
        {[
          { id: 'overview' as AdminTab, label: 'Overview', icon: LayoutDashboard },
          { id: 'requests' as AdminTab, label: 'Requests', icon: FileText },
          {
            id: 'tickets' as AdminTab,
            label: `Support Inbox${kpis.unreadAdmin > 0 ? ` (${kpis.unreadAdmin})` : ''}`,
            icon: Inbox,
          },
          { id: 'pricing' as AdminTab, label: 'Reference Pricing', icon: Tag },
          { id: 'inventory' as AdminTab, label: `Private Inventory (${inventory.length})`, icon: Package },
          { id: 'customers' as AdminTab, label: 'Customer History', icon: Users },
          { id: 'pets' as AdminTab, label: 'Pet Database', icon: Database },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id !== 'tickets') setSelectedTicketId(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Open Ticket Thread Override */}
      {tab === 'tickets' && openTicket ? (
        <TicketThreadView
          ticket={openTicket}
          user={user}
          profile={profile}
          isAdminMode={true}
          onBack={() => setSelectedTicketId(null)}
          onTicketUpdated={loadAdminData}
          onNotify={onNotify}
        />
      ) : tab === 'overview' ? (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Users', value: kpis.totalUsers, bg: 'bg-[#eff6ff]/60' },
              { label: 'New Submissions', value: kpis.newSubs, bg: 'bg-[#fefce8]/70' },
              { label: 'Open Tickets', value: kpis.openTkts, bg: 'bg-[#eff6ff]/70' },
              { label: 'Pending Reviews', value: kpis.pendingReviews, bg: 'bg-[#fefce8]/80' },
              { label: 'Resolved Tickets', value: kpis.resolvedTkts, bg: 'bg-[#fefce8]/70' },
              { label: 'Total Pets', value: kpis.totalPets, bg: 'bg-slate-100/80' },
            ].map((kpi) => (
              <div key={kpi.label} className={`rounded-3xl border border-slate-100 p-5 ${kpi.bg}`}>
                <p className="text-[11px] font-semibold text-slate-600">{kpi.label}</p>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Ticket Status Chart */}
            <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-xl font-bold text-slate-900 mb-4">
                Ticket Pipeline
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '14px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Activity Log */}
            <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Recent Activity</h2>
              {logs.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No activity logged yet.</p>
              ) : (
                <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {logs.slice(0, 12).map((log) => (
                    <li
                      key={log.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3 text-xs space-y-0.5"
                    >
                      <p className="text-slate-800 font-medium leading-snug">{log.summary}</p>
                      <p className="text-[11px] text-slate-400">
                        {log.actorName} · {formatRelativeOrDate(log.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : tab === 'requests' ? (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={reqSearch}
                onChange={(e) => setReqSearch(e.target.value)}
                placeholder="Search request ID or username…"
                className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm"
              />
            </div>
            <select
              value={reqStatus}
              onChange={(e) => setReqStatus(e.target.value as TicketStatus | 'All')}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700"
            >
              <option value="All">All Statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={reqDateFilter}
              onChange={(e) => setReqDateFilter(e.target.value as 'all' | 'today' | '7d' | '30d')}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700"
            >
              <option value="all">All Dates</option>
              <option value="today">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
            {filteredRequests.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No submissions match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-3.5">Request ID</th>
                      <th className="px-4 py-3.5">Customer</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5 text-right">Pets</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Ticket</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRequests.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {sub.requestNumber}
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-900">{sub.ownerName}</p>
                          <p className="text-xs text-slate-500">
                            {sub.robloxUsername || 'No Roblox handle'}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatShortDate(sub.createdAt)}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-800">
                          {sub.totalPets}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <select
                            value={sub.status}
                            onChange={(e) =>
                              handleQuickStatusUpdate(sub, e.target.value as TicketStatus)
                            }
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusColorClasses(sub.status)}`}
                          >
                            {ALL_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={importingId === sub.id}
                              onClick={async () => {
                                setImportingId(sub.id);
                                try {
                                  const count = await importSubmissionToInventory({
                                    submission: sub,
                                    petsCatalog: pets,
                                    actorId: user.uid,
                                    actorName: profile.displayName || 'Admin',
                                  });
                                  await loadInventory();
                                  onNotify(
                                    'success',
                                    'Added to Private Inventory',
                                    `Imported ${count} pet${count === 1 ? '' : 's'} from ${sub.requestNumber}.`,
                                  );
                                } catch (err) {
                                  onNotify(
                                    'error',
                                    'Import failed',
                                    err instanceof Error ? err.message : 'Please try again.',
                                  );
                                } finally {
                                  setImportingId(null);
                                }
                              }}
                              className="rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors disabled:opacity-50"
                            >
                              {importingId === sub.id ? 'Adding…' : '→ Inventory'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTab('tickets');
                                setSelectedTicketId(sub.ticketId);
                              }}
                              className="rounded-full border border-blue-200 bg-blue-50/50 px-3.5 py-1.5 text-xs font-semibold text-[#2563eb] hover:bg-[#2563eb] hover:text-white transition-colors"
                            >
                              Open Ticket
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'tickets' ? (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3 justify-between">
            <div className="flex items-center gap-1.5 flex-wrap">
              {INBOX_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setInboxFilter(f)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    inboxFilter === f
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inboxSearch}
                onChange={(e) => setInboxSearch(e.target.value)}
                placeholder="Search tickets…"
                className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 py-1.5 text-sm"
              />
            </div>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              No tickets in this inbox view.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTicketId(t.id)}
                  className="w-full text-left rounded-3xl border border-slate-200 bg-white p-5 hover:border-[#2563eb] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                      <span className="font-mono font-semibold text-[#2563eb]">{t.ticketNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{t.requestNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.ownerName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeOrDate(t.updatedAt)}</span>
                      {t.unreadByAdmin && (
                        <span className="px-2 py-0.5 rounded-full bg-yellow-400 text-slate-900 text-[10px] font-bold">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="font-display text-lg font-semibold text-slate-900 truncate">
                      {t.subject}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{t.lastMessagePreview}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-slate-500">{t.priority}</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${statusColorClasses(t.status)}`}>
                      {t.status}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'pricing' ? (
        <AdminPricingTab
          user={user}
          profile={profile}
          pets={pets}
          onRefreshCatalog={onRefreshCatalog}
          onNotify={onNotify}
        />
      ) : tab === 'inventory' ? (
        <AdminInventoryTab
          user={user}
          profile={profile}
          pets={pets}
          inventory={inventory}
          onRefreshInventory={loadInventory}
          onNotify={onNotify}
        />
      ) : tab === 'customers' ? (
        <AdminCustomersTab
          profiles={profiles}
          submissions={submissions}
          tickets={tickets}
          onOpenTicket={(tid) => {
            setTab('tickets');
            setSelectedTicketId(tid);
          }}
        />
      ) : (
        /* Pet Database Tab */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Pet Database</h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {pets.length} pets · {catalogFromDb ? 'Synced with Firestore' : 'Showing default catalog'}
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              {!catalogFromDb && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedCatalog}
                  className="rounded-full border border-blue-200 bg-blue-50 px-5 py-2 text-xs font-semibold text-[#2563eb] hover:bg-blue-100 disabled:opacity-50"
                >
                  {seeding ? 'Initializing…' : 'Initialize Catalog in Firestore'}
                </button>
              )}
              <button
                type="button"
                onClick={openCreatePet}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2563eb] px-5 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8]"
              >
                <Plus className="w-4 h-4" />
                Add Pet
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pets
              .filter((p) =>
                !reqSearch.trim()
                  ? true
                  : p.name.toLowerCase().includes(reqSearch.trim().toLowerCase()) ||
                    p.rarity.toLowerCase().includes(reqSearch.trim().toLowerCase()),
              )
              .slice(0, 60)
              .map((pet) => (
              <div
                key={pet.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3.5"
              >
                <PetArtwork
                  name={pet.name}
                  imageUrl={pet.imageUrl}
                  svgKey={pet.svgKey}
                  accentColor={pet.accentColor}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className={`text-[11px] font-semibold ${rarityTextClass(pet.rarity)}`}>
                    {pet.rarity} {!pet.active && '· Hidden'}
                  </p>
                  <p className="font-display text-base font-semibold text-slate-900 truncate">
                    {pet.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {pet.isPopular ? 'Popular' : 'Standard'}
                  </p>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit ${pet.name}`}
                    onClick={() => openEditPet(pet)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {catalogFromDb && (
                    <button
                      type="button"
                      aria-label={`Delete ${pet.name}`}
                      onClick={async () => {
                        await deleteCatalogPet(pet.id, pet.name, user.uid, profile.displayName || 'Admin');
                        onRefreshCatalog();
                        loadAdminData();
                        onNotify('info', 'Pet deleted', pet.name);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {pets.length > 60 && (
            <p className="text-xs text-slate-500 text-center tabular-nums">
              Showing first 60 of {pets.length} pets. All {pets.length} pets are active in the catalog and searchable on the Pet Collection and Sell Your Pets pages.
            </p>
          )}
        </div>
      )}

      {/* Pet Editor Modal */}
      {petFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setPetFormOpen(false)}
        >
          <form
            onSubmit={handleSavePet}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white border border-blue-100 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-slate-900">
                {editingPetId ? 'Edit Pet' : 'Add New Pet'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setPetFormOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pet Name</label>
              <input
                type="text"
                maxLength={80}
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Rarity</label>
                <select
                  value={petRarity}
                  onChange={(e) => setPetRarity(e.target.value as PetRarity)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {ALL_RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={petCategoryId}
                  onChange={(e) => setPetCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Illustration Key</label>
                <select
                  value={petSvgKey}
                  onChange={(e) => setPetSvgKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {SVG_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Accent Color</label>
                <select
                  value={petAccent}
                  onChange={(e) => setPetAccent(e.target.value as AccentColor)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {ACCENT_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Image URL (Optional)
              </label>
              <input
                type="text"
                maxLength={500}
                value={petImageUrl}
                onChange={(e) => setPetImageUrl(e.target.value)}
                placeholder="/src/assets/images/… or leave empty for vector artwork"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-6 pt-1 text-sm text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={petPopular}
                  onChange={(e) => setPetPopular(e.target.checked)}
                  className="w-4 h-4 accent-[#2563eb]"
                />
                Popular on Homepage
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={petActive}
                  onChange={(e) => setPetActive(e.target.checked)}
                  className="w-4 h-4 accent-[#2563eb]"
                />
                Active in Catalog
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPetFormOpen(false)}
                className="rounded-full border border-slate-200 px-5 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPet}
                className="rounded-full bg-[#2563eb] px-6 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
              >
                {savingPet ? 'Saving…' : 'Save Pet'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
