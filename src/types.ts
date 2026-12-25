import type { Timestamp } from 'firebase/firestore';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mazenhaleem908@gmail.com';

export type PetRarity = 'Common' | 'Uncommon' | 'Rare' | 'Ultra-Rare' | 'Legendary';
export type AccentColor = 'purple' | 'pink' | 'blue' | 'yellow' | 'mint';
export type PotionType = 'Normal' | 'Fly' | 'Ride' | 'Fly Ride';
export type NeonType = 'Normal' | 'Neon' | 'Mega Neon';
export type PetAge =
  | 'Newborn'
  | 'Junior'
  | 'Pre-Teen'
  | 'Teen'
  | 'Post-Teen'
  | 'Full Grown'
  | 'Reborn'
  | 'Twinkle'
  | 'Sparkle'
  | 'Flare'
  | 'Sunshine'
  | 'Luminous';

export type TicketStatus =
  | 'New'
  | 'Under Review'
  | 'Waiting for Customer'
  | 'In Discussion'
  | 'Resolved'
  | 'Closed';

export type TicketPriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type ContactPreference = 'ticket' | 'email' | 'both';
export type NotificationType =
  | 'request_submitted'
  | 'admin_replied'
  | 'status_changed'
  | 'new_message'
  | 'info_requested'
  | 'ticket_resolved';

export type AppPage =
  | 'home'
  | 'how-it-works'
  | 'privacy'
  | 'terms'
  | 'accepts'
  | 'collection'
  | 'pet-detail'
  | 'sell'
  | 'dashboard'
  | 'support'
  | 'profile'
  | 'admin';

export type PetAvailability = 'Accepting' | 'High Demand' | 'Paused';
export const ALL_AVAILABILITIES: PetAvailability[] = ['Accepting', 'High Demand', 'Paused'];

export interface RecentViewedItem {
  petId: string;
  potion?: PotionType;
  neonType?: NeonType;
  viewedAt: number;
}

export type DashboardTab =
  | 'overview'
  | 'requests'
  | 'tickets'
  | 'notifications'
  | 'profile'
  | 'settings';

export type AdminTab =
  | 'overview'
  | 'requests'
  | 'tickets'
  | 'pricing'
  | 'inventory'
  | 'customers'
  | 'pets';

export type InventoryStatus = 'In Stock' | 'Reserved' | 'Completed' | 'Hold';
export const ALL_INVENTORY_STATUSES: InventoryStatus[] = ['In Stock', 'Reserved', 'Completed', 'Hold'];

export const ALL_POTIONS: PotionType[] = ['Normal', 'Fly', 'Ride', 'Fly Ride'];
export const ALL_NEONS: NeonType[] = ['Normal', 'Neon', 'Mega Neon'];
export const NORMAL_AGES: PetAge[] = [
  'Newborn',
  'Junior',
  'Pre-Teen',
  'Teen',
  'Post-Teen',
  'Full Grown',
];
export const NEON_AGES: PetAge[] = [
  'Reborn',
  'Twinkle',
  'Sparkle',
  'Flare',
  'Sunshine',
  'Luminous',
];
export const ALL_STATUSES: TicketStatus[] = [
  'New',
  'Under Review',
  'Waiting for Customer',
  'In Discussion',
  'Resolved',
  'Closed',
];
export const ALL_PRIORITIES: TicketPriority[] = ['Low', 'Normal', 'High', 'Urgent'];
export const ALL_RARITIES: PetRarity[] = ['Legendary', 'Ultra-Rare', 'Rare', 'Uncommon', 'Common'];

// Validation bounds matching firebase-blueprint.json verbatim
export const LIMITS = {
  DISPLAY_NAME_MAX: 80,
  ROBLOX_USERNAME_MAX: 40,
  BIO_MAX: 300,
  EMAIL_MAX: 160,
  NOTES_MAX: 1000,
  SUBJECT_MAX: 140,
  MESSAGE_MAX: 2000,
  ADMIN_NOTE_MAX: 1500,
  FILE_NAME_MAX: 120,
  MAX_PETS: 500,
  SLOTS_PER_PAGE: 9,
  MAX_PAGES: 56,
  MAX_UPLOAD_BYTES: 3 * 1024 * 1024,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  robloxUsername?: string;
  avatarUrl?: string;
  role: 'user' | 'admin';
  bio?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PrivateContact {
  uid: string;
  email: string;
  notifyByEmail: boolean;
  notifyByTicket: boolean;
  preferredContact: ContactPreference;
  updatedAt?: Timestamp | null;
}

export interface PetCategory {
  id: string;
  name: string;
  description?: string;
  colorKey: AccentColor;
  sortOrder: number;
}

export interface PetCatalogItem {
  id: string;
  name: string;
  rarity: PetRarity;
  categoryId: string;
  imageUrl?: string;
  svgKey?: string;
  accentColor: AccentColor;
  availableAttributes: string[];
  isPopular: boolean;
  active: boolean;
  value?: number;
  valueNoPot?: number;
  valueNeon?: number;
  valueMega?: number;
  valueRank?: number;
  origin?: string;
  isEgg?: boolean;
  availability?: PetAvailability;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SelectedPetSlot {
  slotKey: string; // `${pageIndex}-${slotIndex}`
  pageIndex: number;
  slotIndex: number;
  petId: string;
  petName: string;
  rarity: PetRarity;
  categoryId: string;
  imageUrl?: string;
  svgKey?: string;
  accentColor: AccentColor;
  potion: PotionType;
  neonType: NeonType;
  age: PetAge;
}

export interface UploadedImage {
  id: string;
  fileName: string;
  url: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
}

export interface PetSubmission {
  id: string;
  requestNumber: string;
  ownerId: string;
  ownerName: string;
  robloxUsername: string;
  status: TicketStatus;
  totalPets: number;
  contactPreference: ContactPreference;
  notes: string;
  ticketId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SubmissionPet {
  id: string;
  ownerId: string;
  petId: string;
  petName: string;
  rarity: PetRarity;
  categoryId: string;
  imageUrl?: string;
  svgKey?: string;
  accentColor: AccentColor;
  potion: PotionType;
  neonType: NeonType;
  age: PetAge;
  slotIndex: number;
  pageIndex: number;
  createdAt?: Timestamp | null;
}

export interface SubmissionImage {
  id: string;
  ownerId: string;
  fileName: string;
  url: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  createdAt?: Timestamp | null;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  submissionId: string;
  requestNumber: string;
  ownerId: string;
  ownerName: string;
  robloxUsername: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedTo: string;
  totalPets: number;
  lastMessagePreview: string;
  lastMessageBy: 'user' | 'admin';
  unreadByAdmin: boolean;
  unreadByUser: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: 'user' | 'admin';
  body: string;
  attachmentUrl?: string;
  attachmentName?: string;
  createdAt?: Timestamp | null;
}

export interface TicketAttachment {
  id: string;
  ticketId: string;
  ownerId: string;
  uploadedBy: string;
  fileName: string;
  url: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  createdAt?: Timestamp | null;
}

export interface AdminNote {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt?: Timestamp | null;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string;
  isRead: boolean;
  createdAt?: Timestamp | null;
}

export interface InventoryItem {
  id: string;
  petId: string;
  petName: string;
  rarity: PetRarity;
  imageUrl?: string;
  svgKey?: string;
  accentColor: AccentColor;
  potion: PotionType;
  neonType: NeonType;
  age: PetAge;
  quantity: number;
  status: InventoryStatus;
  sourceRequestNumber?: string;
  referenceValue?: number;
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: 'submission' | 'ticket' | 'pet' | 'category' | 'profile' | 'inventory';
  entityId: string;
  summary: string;
  createdAt?: Timestamp | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}
