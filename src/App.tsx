import { ChatBot } from './components/ChatBot';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { MotionConfig } from 'framer-motion';
import { useScrollReveal } from './hooks/useScrollReveal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { DEFAULT_CATEGORIES, DEFAULT_PETS } from './data/petCatalog';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  ensureUserProfile,
  fetchCatalog,
  fetchUserDashboardData,
} from './lib/firestoreService';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CollectionPage } from './pages/CollectionPage';
import { HomePage } from './pages/HomePage';
import { LegalPage } from './pages/LegalPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { PetDetailPage } from './pages/PetDetailPage';
import { SellPetsPage } from './pages/SellPetsPage';
import { SupportPage } from './pages/SupportPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { WhatWeAcceptPage } from './pages/WhatWeAcceptPage';
import {
  LIMITS,
  type AppNotification,
  type AppPage,
  type DashboardTab,
  type NeonType,
  type PetCatalogItem,
  type PetCategory,
  type PetSubmission,
  type PotionType,
  type PrivateContact,
  type RecentViewedItem,
  type SelectedPetSlot,
  type SupportTicket,
  type ToastMessage,
  type UserProfile,
} from './types';

const RECENT_PETS_KEY = 'bloxistar_recent_pets_v1';
const RECENT_VIEWED_PREFIX = 'bloxistar_recent_viewed_';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  useScrollReveal(currentPage);
  const [prevPage, setPrevPage] = useState<AppPage>('home');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('overview');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [collectionCategory, setCollectionCategory] = useState<string>('all');
  const [selectedPetDetail, setSelectedPetDetail] = useState<{
    pet: PetCatalogItem;
    neonType?: NeonType;
    potion?: PotionType;
  } | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [contact, setContact] = useState<PrivateContact | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [categories, setCategories] = useState<PetCategory[]>(DEFAULT_CATEGORIES);
  const [pets, setPets] = useState<PetCatalogItem[]>(DEFAULT_PETS);
  const [catalogFromDb, setCatalogFromDb] = useState(false);

  const [submissions, setSubmissions] = useState<PetSubmission[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [slots, setSlots] = useState<SelectedPetSlot[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bloxistar_slots_v1') || '[]');
      return Array.isArray(saved) ? saved.slice(0, LIMITS.MAX_PETS) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('bloxistar_slots_v1', JSON.stringify(slots));
    } catch {
      // Storage unavailable
    }
  }, [slots]);
  const [recentPetIds, setRecentPetIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_PETS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 8) : [];
    } catch {
      return [];
    }
  });
  const [recentViewed, setRecentViewed] = useState<RecentViewedItem[]>([]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', title: string, message?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  const refreshCatalog = useCallback(async () => {
    const result = await fetchCatalog();
    setCategories(result.categories);
    setPets(result.pets);
    setCatalogFromDb(result.fromDatabase);
  }, []);

  const refreshDashboard = useCallback(async (uid?: string) => {
    const targetUid = uid || auth.currentUser?.uid;
    if (!targetUid) return;
    setDashboardLoading(true);
    try {
      const data = await fetchUserDashboardData(targetUid);
      setSubmissions(data.submissions);
      setTickets(data.tickets);
      setNotifications(data.notifications);
    } catch {
      // Handled gracefully
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    refreshCatalog();

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const ensured = await ensureUserProfile(nextUser);
          setProfile(ensured.profile);
          setContact(ensured.contact);
          setIsAdmin(ensured.isAdmin);
          await refreshDashboard(nextUser.uid);
        } catch (err) {
          console.error('Profile sync error:', err);
          notify('error', 'Profile sync issue', 'Please refresh if your account data did not load.');
        }
      } else {
        setProfile(null);
        setContact(null);
        setIsAdmin(false);
        setSubmissions([]);
        setTickets([]);
        setNotifications([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [refreshCatalog, refreshDashboard, notify]);

  // Persist recently viewed pets per signed-in user or guest
  useEffect(() => {
    const storageKey = `${RECENT_VIEWED_PREFIX}${user?.uid || 'guest'}`;
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setRecentViewed(Array.isArray(parsed) ? parsed.slice(0, 10) : []);
    } catch {
      setRecentViewed([]);
    }
  }, [user?.uid]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', 'Signed in to Bloxistar', 'Welcome back!');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      console.error('Google sign-in failed:', code || err);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      const host = window.location.hostname;
      const reasons: Record<string, string> = {
        'auth/unauthorized-domain': `This domain (${host}) is not allowed to sign in yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
        'auth/popup-blocked': 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.',
        'auth/operation-not-allowed': 'Google sign-in is turned off for this site. Enable Google in Firebase Console → Authentication → Sign-in method.',
        'auth/network-request-failed': 'Could not reach Google. Check your internet connection and try again.',
        'auth/too-many-requests': 'Too many sign-in attempts. Please wait a few minutes and try again.',
        'auth/user-disabled': 'This account has been disabled. Contact support for help.',
        'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
        'auth/invalid-api-key': 'The site\'s Firebase settings are invalid. Please contact support.',
        'auth/internal-error': 'Google sign-in hit an internal error. Please try again.',
      };
      notify('error', 'Sign-in failed', reasons[code] || `Google sign-in did not complete${code ? ` (${code})` : ''}. Please try again.`);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSelectedTicketId(null);
      setCurrentPage('home');
      notify('info', 'Signed out', 'See you next time!');
    } catch {
      notify('error', 'Could not sign out', 'Please try again.');
    }
  };

  const handleNavigate = (page: AppPage, nextTab?: DashboardTab) => {
    if (page === 'accepts' || page === 'collection') page = 'sell'; // pages removed
    if (page === 'profile') {
      setCurrentPage('dashboard');
      setDashboardTab('profile');
      setSelectedTicketId(null);
    } else if (page === 'dashboard') {
      setCurrentPage('dashboard');
      if (nextTab) setDashboardTab(nextTab);
      if (nextTab !== 'tickets') setSelectedTicketId(null);
    } else {
      setCurrentPage(page);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRecordRecentPet = (petId: string) => {
    setRecentPetIds((prev) => {
      const next = [petId, ...prev.filter((id) => id !== petId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_PETS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  const handleOpenPetDetail = (
    pet: PetCatalogItem,
    preset?: { neonType?: NeonType; potion?: PotionType },
  ) => {
    if (currentPage !== 'pet-detail') setPrevPage(currentPage);
    setSelectedPetDetail({
      pet,
      neonType: preset?.neonType || 'Normal',
      potion: preset?.potion || 'Normal',
    });
    const entry: RecentViewedItem = {
      petId: pet.id,
      neonType: preset?.neonType || 'Normal',
      potion: preset?.potion || 'Normal',
      viewedAt: Date.now(),
    };
    setRecentViewed((prev) => {
      const next = [entry, ...prev.filter((item) => item.petId !== pet.id)].slice(0, 10);
      try {
        localStorage.setItem(`${RECENT_VIEWED_PREFIX}${user?.uid || 'guest'}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    handleRecordRecentPet(pet.id);
    setCurrentPage('pet-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAddPet = (
    pet: PetCatalogItem,
    potion: PotionType = 'Normal',
    neonType: NeonType = 'Normal',
  ) => {
    let placed = false;
    for (let p = 0; p < LIMITS.MAX_PAGES && !placed; p++) {
      for (let s = 0; s < LIMITS.SLOTS_PER_PAGE && !placed; s++) {
        const key = `${p}-${s}`;
        if (!slots.some((item) => item.slotKey === key)) {
          const newSlot: SelectedPetSlot = {
            slotKey: key,
            pageIndex: p,
            slotIndex: s,
            petId: pet.id,
            petName: pet.name,
            rarity: pet.rarity,
            categoryId: pet.categoryId,
            imageUrl: pet.imageUrl,
            svgKey: pet.svgKey,
            accentColor: pet.accentColor,
            potion,
            neonType,
            age: neonType === 'Normal' ? 'Newborn' : 'Reborn',
          };
          setSlots((prev) =>
            [...prev, newSlot].sort(
              (a, b) => a.pageIndex * 9 + a.slotIndex - (b.pageIndex * 9 + b.slotIndex),
            ),
          );
          handleRecordRecentPet(pet.id);
          notify('success', `${pet.name} added`, `Placed on Page ${p + 1}, Slot ${s + 1}.`);
          placed = true;
        }
      }
    }
    if (!placed) {
      notify('info', 'Grid is full', `You have reached the ${LIMITS.MAX_PETS}-pet submission limit.`);
    }
    handleNavigate('sell');
  };

  const handleOpenTicket = async (ticketId: string) => {
    await refreshDashboard();
    setCurrentPage('dashboard');
    setDashboardTab('tickets');
    setSelectedTicketId(ticketId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="never">
        <div className="min-h-screen flex flex-col bg-white text-slate-800">
          <Navbar
            currentPage={currentPage}
            onNavigate={handleNavigate}
            user={user}
            profile={profile}
            isAdmin={isAdmin}
            unreadCount={unreadCount}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            authLoading={authLoading || !authReady}
            pets={pets}
            categories={categories}
            onOpenPetDetail={handleOpenPetDetail}
          />

          <main key={currentPage} className="blx-page flex-1">
            {currentPage === 'home' && (
              <HomePage
                petCount={pets.filter((p) => p.active).length}
                onNavigate={handleNavigate}
              />
            )}

            {currentPage === 'accepts' && (
              <WhatWeAcceptPage
                pets={pets}
                onNavigate={handleNavigate}
                onOpenPetDetail={handleOpenPetDetail}
                onQuickAddPet={(pet) => handleQuickAddPet(pet)}
              />
            )}

            {currentPage === 'pet-detail' && selectedPetDetail && (
              <PetDetailPage
                pet={selectedPetDetail.pet}
                initialNeonType={selectedPetDetail.neonType}
                initialPotion={selectedPetDetail.potion}
                allPets={pets}
                categories={categories}
                onBack={() => handleNavigate(prevPage === 'pet-detail' ? 'home' : prevPage)}
                onNavigate={handleNavigate}
                onAddToSubmission={(pet, potion, neonType) =>
                  handleQuickAddPet(pet, potion, neonType)
                }
                onOpenPetDetail={handleOpenPetDetail}
              />
            )}

            {currentPage === 'how-it-works' && (
              <HowItWorksPage onNavigate={handleNavigate} />
            )}

            {(currentPage === 'privacy' || currentPage === 'terms') && <LegalPage page={currentPage} />}

            {currentPage === 'collection' && (
              <CollectionPage
                pets={pets}
                categories={categories}
                initialCategoryId={collectionCategory}
                onQuickAddPet={(pet) => handleQuickAddPet(pet)}
                onOpenPetDetail={handleOpenPetDetail}
              />
            )}

            {currentPage === 'sell' && (
              <SellPetsPage
                user={user}
                profile={profile}
                contact={contact}
                pets={pets}
                categories={categories}
                slots={slots}
                setSlots={setSlots}
                recentPetIds={recentPetIds}
                onRecordRecentPet={handleRecordRecentPet}
                onSignIn={handleSignIn}
                onOpenTicket={handleOpenTicket}
                onNavigate={handleNavigate}
                onNotify={notify}
                onSubmissionComplete={() => refreshDashboard()}
              />
            )}

            {currentPage === 'dashboard' && (
              <UserDashboardPage
                user={user}
                profile={profile}
                contact={contact}
                submissions={submissions}
                tickets={tickets}
                notifications={notifications}
                loading={dashboardLoading}
                activeTab={dashboardTab}
                onTabChange={setDashboardTab}
                selectedTicketId={selectedTicketId}
                onSelectTicketId={setSelectedTicketId}
                onRefresh={() => refreshDashboard()}
                onSignIn={handleSignIn}
                onNavigate={handleNavigate}
                onProfileSaved={(displayName, robloxUsername, bio) => {
                  setProfile((prev) =>
                    prev ? { ...prev, displayName, robloxUsername, bio } : prev,
                  );
                }}
                onContactSaved={(next) => setContact(next)}
                onNotify={notify}
              />
            )}

            {currentPage === 'support' && (
              <SupportPage
                user={user}
                tickets={tickets}
                onSignIn={handleSignIn}
                onOpenTicket={handleOpenTicket}
                onNavigate={handleNavigate}
              />
            )}

            {currentPage === 'admin' && (
              user && profile && isAdmin ? (
                <AdminDashboardPage
                  user={user}
                  profile={profile}
                  pets={pets}
                  categories={categories}
                  catalogFromDb={catalogFromDb}
                  onRefreshCatalog={refreshCatalog}
                  onNotify={notify}
                />
              ) : (
                <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
                  <h1 className="font-display text-3xl font-bold text-slate-900">
                    Admin Access Required
                  </h1>
                  <p className="text-sm text-slate-600">
                    Please sign in with an authorized administrator account to access this console.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNavigate('home')}
                    className="rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]"
                  >
                    Return Home
                  </button>
                </div>
              )
            )}
          </main>

          <Footer onNavigate={handleNavigate} />

          <ChatBot onNavigate={handleNavigate} />
        <ToastContainer
            toasts={toasts}
            onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          />
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
