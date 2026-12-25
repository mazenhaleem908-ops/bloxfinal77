import { FcGoogle } from 'react-icons/fc';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  HeadphonesIcon,
  LayoutDashboard,
  LogOut,
  CheckCircle2,
  FileText,
  Grid3X3,
  Home,
  PlusCircle,
  Search,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { PetArtwork, PetAttributeBadges, rarityTextClass } from './PetArtwork';
import type {
  AppPage,
  DashboardTab,
  NeonType,
  PetCatalogItem,
  PetCategory,
  PotionType,
  UserProfile,
} from '../types';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage, dashboardTab?: DashboardTab) => void;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  unreadCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  authLoading: boolean;
  pets: PetCatalogItem[];
  categories: PetCategory[];
  onOpenPetDetail: (pet: PetCatalogItem, preset?: { neonType?: NeonType; potion?: PotionType }) => void;
}

const t = {
  searchPlaceholder: 'Search pets, rarities, categories, Neon, Mega…',
  home: 'Home',
  sell: 'Sell Your Pets',
  accepts: 'What We Accept',
  collection: 'Pet Collection',
  requests: 'My Requests',
  support: 'Support',
  admin: 'Admin',
  signIn: 'Sign In',
  loading: 'Loading…',
  noResults: 'No matching pets found',
  viewAll: 'Search all pets in Collection',
};

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  user,
  profile,
  isAdmin,
  unreadCount,
  onSignIn,
  onSignOut,
  authLoading,
  pets,
  categories,
  onOpenPetDetail,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: { id: AppPage; label: string; dashboardTab?: DashboardTab; highlight?: boolean }[] = [
    { id: 'home', label: t.home },
    { id: 'sell', label: t.sell, highlight: true },
    { id: 'dashboard', label: t.requests, dashboardTab: 'requests' },
    { id: 'support', label: t.support },
  ];

  const categoryNameMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, c.name.toLowerCase()));
    return m;
  }, [categories]);

  const searchSuggestions = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw) return { items: [] as { pet: PetCatalogItem; presetNeon: NeonType }[], presetNeon: 'Normal' as NeonType };

    let presetNeon: NeonType = 'Normal';
    let clean = raw;
    if (/\bmega\b/.test(clean)) {
      presetNeon = 'Mega Neon';
      clean = clean.replace(/\bmega\b/g, '').replace(/\bneon\b/g, '').trim();
    } else if (/\bneon\b/.test(clean)) {
      presetNeon = 'Neon';
      clean = clean.replace(/\bneon\b/g, '').trim();
    }

    const terms = clean.split(/\s+/).filter(Boolean);
    const matches = pets
      .filter((pet) => {
        if (!clean && presetNeon !== 'Normal') {
          return presetNeon === 'Mega Neon' ? (pet.valueMega ?? 0) > 0 : (pet.valueNeon ?? 0) > 0;
        }
        const hay = `${pet.name} ${pet.rarity} ${categoryNameMap.get(pet.categoryId) || ''} ${pet.origin || ''}`.toLowerCase();
        return terms.every((term) => hay.includes(term));
      })
      .sort((a, b) => {
        const aExact = clean && a.name.toLowerCase().startsWith(clean) ? 1 : 0;
        const bExact = clean && b.name.toLowerCase().startsWith(clean) ? 1 : 0;
        if (bExact !== aExact) return bExact - aExact;
        return (b.value ?? 0) - (a.value ?? 0);
      })
      .slice(0, 7)
      .map((pet) => ({ pet, presetNeon }));

    return { items: matches, presetNeon };
  }, [query, pets, categoryNameMap]);

  const handleLinkClick = (page: AppPage, dashboardTab?: DashboardTab) => {
    onNavigate(page, dashboardTab);
    setProfileOpen(false);
  };

  const handlePickSuggestion = (pet: PetCatalogItem, presetNeon: NeonType) => {
    setQuery('');
    setSearchFocused(false);
    setMobileSearchOpen(false);
    onOpenPetDetail(pet, { neonType: presetNeon, potion: 'Normal' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchSuggestions.items.length > 0) {
      const top = searchSuggestions.items[0];
      handlePickSuggestion(top.pet, top.presetNeon);
    } else {
      setSearchFocused(false);
      setMobileSearchOpen(false);
      onNavigate('collection');
    }
  };

  const renderSuggestionsDropdown = () => (
    <AnimatePresence>
      {searchFocused && query.trim().length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.14 }}
          className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white border border-slate-200 overflow-hidden z-50"
        >
          {searchSuggestions.items.length === 0 ? (
            <div className="px-4 py-6 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">{t.noResults}</p>
              <button
                type="button"
                onClick={() => {
                  setSearchFocused(false);
                  setMobileSearchOpen(false);
                  onNavigate('collection');
                }}
                className="text-xs font-semibold text-[#2563eb] hover:underline"
              >
                {t.viewAll}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              {searchSuggestions.items.map(({ pet, presetNeon }) => {
                return (
                  <li key={`${pet.id}-${presetNeon}`}>
                    <button
                      type="button"
                      onClick={() => handlePickSuggestion(pet, presetNeon)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-blue-50/70 transition-colors"
                    >
                      <div className="relative shrink-0">
                        <PetArtwork
                          name={pet.name}
                          imageUrl={pet.imageUrl}
                          svgKey={pet.svgKey}
                          accentColor={pet.accentColor}
                          neonType={presetNeon}
                          size="sm"
                        />
                        {presetNeon !== 'Normal' && (
                          <PetAttributeBadges
                            potion="Normal"
                            neonType={presetNeon}
                            size="xs"
                            className="absolute -bottom-1 -right-1"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-sm font-semibold text-slate-900 truncate">
                          {presetNeon !== 'Normal' ? `${presetNeon} ` : ''}
                          {pet.name}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <span className={`font-medium ${rarityTextClass(pet.rarity)}`}>
                            {pet.rarity}
                          </span>
                          {pet.availability === 'High Demand' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">High Demand</span>
                            </>
                          )}
                          {pet.availability === 'Paused' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-500">Paused</span>
                            </>
                          )}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
              <li className="bg-slate-50 px-4 py-2.5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setSearchFocused(false);
                    setMobileSearchOpen(false);
                    onNavigate('collection');
                  }}
                  className="text-xs font-semibold text-[#2563eb] hover:underline"
                >
                  {t.viewAll} →
                </button>
              </li>
            </ul>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const isHomeTop = currentPage === 'home' && !scrolled && !mobileSearchOpen;

  const tabs = [
    { id: 'home' as AppPage, Icon: Home, en: 'Home' },
    { id: 'sell' as AppPage, Icon: PlusCircle, en: 'Sell' },
    { id: 'dashboard' as AppPage, Icon: FileText, en: 'Requests', tab: 'requests' as DashboardTab },
    { id: 'support' as AppPage, Icon: HeadphonesIcon, en: 'Support' },
    ...(isAdmin ? [{ id: 'admin' as AppPage, Icon: Shield, en: 'Admin' }] : []),
  ];

  return (
    <>
    <header data-blue
      className={`${
        currentPage === 'home' ? 'fixed top-0 left-0 right-0' : 'sticky top-0'
      } z-40 w-full text-white transition-all duration-200 ${
        isHomeTop
          ? 'bg-[#0a2d73]/38 backdrop-blur-md border-b border-blue-200/15'
          : 'bg-[#0a2863]/92 backdrop-blur-xl border-b border-blue-300/20 shadow-lg'
      }`}
    >
      {/* Row 1: Logo · Global Search · Utility Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Bloxistar Wordmark (White & Royal Blue, matching footer style) */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-2xl sm:text-[1.7rem] font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg px-1"
        >
          Bloxi<span className="text-[#3b82f6]">star</span>
        </button>

        {/* Central Search Bar (Desktop & Tablet) */}
        <div ref={searchRef} className="hidden md:block flex-1 max-w-2xl relative">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={t.searchPlaceholder}
              aria-label="Search Adopt Me pets"
              className={`w-full rounded-full border pl-11 pr-10 py-2.5 text-sm text-white placeholder:text-blue-100/75 focus:outline-none transition-colors ${
                isHomeTop
                  ? 'bg-white/10 border-white/25 backdrop-blur-sm focus:bg-white/20 focus:border-blue-300'
                  : 'bg-[#103680]/80 border-blue-300/25 focus:bg-[#144096] focus:border-blue-300'
              }`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>
          {renderSuggestionsDropdown()}
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            aria-label="Toggle search"
            onClick={() => {
              setMobileSearchOpen((v) => !v);
              setSearchFocused(true);
            }}
            className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Notifications */}
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => handleLinkClick('dashboard', 'notifications')}
            className="relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-lg bg-yellow-400 text-slate-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Support shortcut (Desktop) */}
          <button
            type="button"
            aria-label="Support"
            onClick={() => handleLinkClick('support')}
            className="hidden sm:inline-flex p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <HeadphonesIcon className="w-5 h-5" />
          </button>

          {/* Sign In / Profile */}
          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 pl-1.5 pr-3 py-1 text-sm font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.displayName || 'Profile'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-yellow-400 text-slate-950 flex items-center justify-center text-xs font-bold">
                    {(profile?.displayName || user.displayName || 'P').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[96px] truncate hidden sm:inline">
                  {profile?.displayName || user.displayName || 'Profile'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white text-slate-800 py-2 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => handleLinkClick('dashboard', 'overview')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-[#2563eb] flex items-center gap-2.5"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      My Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLinkClick('dashboard', 'notifications')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-[#2563eb] flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bell className="w-4 h-4" />
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="text-xs font-semibold text-amber-600 tabular-nums">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLinkClick('profile', 'profile')}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-[#2563eb] flex items-center gap-2.5"
                    >
                      <UserIcon className="w-4 h-4" />
                      Profile &amp; Settings
                    </button>
                    {isAdmin && (
                      <>
                        <div className="my-1.5 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => handleLinkClick('admin')}
                          className="w-full px-4 py-2 text-left text-sm font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2.5"
                        >
                          <Shield className="w-4 h-4" />
                          Admin Dashboard
                        </button>
                      </>
                    )}
                    <div className="my-1.5 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="rounded-lg bg-yellow-400 px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:bg-yellow-300 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-2"><FcGoogle className="w-4 h-4 shrink-0 bg-white rounded-full" aria-hidden />{authLoading ? t.loading : t.signIn}</span>
            </button>
          )}

        </div>
      </div>

      {/* Row 2: Secondary Category Navigation (Desktop) */}
      <div
        className={`hidden lg:block border-t transition-colors duration-200 ${
          isHomeTop ? 'bg-[#0a2d73]/25 border-white/10' : 'bg-[#072052]/85 border-blue-300/15'
        }`}
      >
        <nav
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 relative flex items-center justify-center"
          aria-label="Primary navigation"
        >
          <div className="flex items-center gap-6">
            {navItems.map((item) => {
              const active =
                currentPage === item.id ||
                (item.id === 'collection' && currentPage === 'pet-detail');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id, item.dashboardTab)}
                  className={`relative h-11 inline-flex items-center text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-yellow-400'
                      : item.highlight
                        ? 'text-amber-300 hover:text-yellow-300'
                        : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="blx-nav-underline"
                      className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t-full bg-yellow-400"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className={`absolute right-8 inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                currentPage === 'admin'
                  ? 'text-yellow-400'
                  : 'text-sky-300 hover:text-yellow-300'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              {t.admin}
            </button>
          )}
        </nav>
      </div>

      {/* Mobile Search Drawer */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#101f36] border-t border-white/10 px-4 py-3 overflow-visible relative"
          >
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={query}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-full bg-[#15243d] border border-white/15 pl-10 pr-9 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-yellow-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
            {renderSuggestionsDropdown()}
          </motion.div>
        )}
      </AnimatePresence>

    </header>

    {/* Mobile bottom bar (outside the header so it stays fixed to the screen) */}
    <nav aria-label="Mobile navigation"
      className="blx-tabbar lg:hidden fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
      {tabs.map(({ id, Icon, en, tab }: (typeof tabs)[number] & { tab?: DashboardTab }) => {
        const active = currentPage === id || (id === 'collection' && currentPage === 'pet-detail');
        return (
          <button key={id} type="button" aria-current={active ? 'page' : undefined}
            onClick={() => handleLinkClick(id, tab)}
            className={`flex h-16 flex-1 min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
              active ? 'text-[#2563eb]' : 'text-slate-500'
            }`}>
            <Icon className="w-5 h-5" />
            {en}
          </button>
        );
      })}
    </nav>
    </>
  );
};
