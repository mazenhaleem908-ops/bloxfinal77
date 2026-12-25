import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_CATEGORIES, DEFAULT_PETS } from '../data/petCatalog';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  LIMITS,
  type ActivityLog,
  type AdminNote,
  type AppNotification,
  type ContactPreference,
  type InventoryItem,
  type InventoryStatus,
  type PetAvailability,
  type PetCatalogItem,
  type PetCategory,
  type PetSubmission,
  type PrivateContact,
  type SelectedPetSlot,
  type SubmissionImage,
  type SubmissionPet,
  type SupportTicket,
  type TicketAttachment,
  type TicketMessage,
  type TicketPriority,
  type TicketStatus,
  type UploadedImage,
  type UserProfile,
} from '../types';
import { db, generateCode, handleFirestoreError, OperationType, safeId } from './firebase';
import { notifyEmail } from './notify';

export function isUserBootstrappedAdmin(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL);
}

export async function ensureUserProfile(user: User): Promise<{
  profile: UserProfile;
  contact: PrivateContact;
  isAdmin: boolean;
}> {
  const uid = user.uid;
  const profilePath = `profiles/${uid}`;
  const contactPath = `profiles/${uid}/private/contact`;
  const adminFlagPath = `admins/${uid}`;

  let isAdmin = isUserBootstrappedAdmin(user);
  if (!isAdmin && user.emailVerified) {
    try {
      const adminSnap = await getDoc(doc(db, adminFlagPath));
      void adminSnap; // only the configured email is admin
    } catch {
      // Non-admin or inaccessible
    }
  }

  let profile: UserProfile | null = null;
  try {
    const snap = await getDoc(doc(db, profilePath));
    if (snap.exists()) {
      profile = snap.data() as UserProfile;
      // role field does not grant admin
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profile) {
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Player').slice(
      0,
      LIMITS.DISPLAY_NAME_MAX,
    );
    const newProfile = {
      uid,
      displayName,
      robloxUsername: '',
      avatarUrl: (user.photoURL || '').slice(0, 500),
      role: isAdmin ? 'admin' : 'user',
      bio: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, profilePath), newProfile);
      profile = { ...newProfile, createdAt: null, updatedAt: null } as UserProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
  }

  let contact: PrivateContact | null = null;
  try {
    const cSnap = await getDoc(doc(db, contactPath));
    if (cSnap.exists()) {
      contact = cSnap.data() as PrivateContact;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, contactPath);
  }

  if (!contact) {
    const newContact = {
      uid,
      email: (user.email || '').slice(0, LIMITS.EMAIL_MAX),
      notifyByEmail: true,
      notifyByTicket: true,
      preferredContact: 'both' as ContactPreference,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, contactPath), newContact);
      contact = { ...newContact, updatedAt: null } as PrivateContact;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, contactPath);
    }
  }

  return { profile, contact, isAdmin };
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; robloxUsername: string; bio: string },
): Promise<void> {
  const path = `profiles/${uid}`;
  try {
    await updateDoc(doc(db, path), {
      displayName: updates.displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX),
      robloxUsername: updates.robloxUsername.trim().slice(0, LIMITS.ROBLOX_USERNAME_MAX),
      bio: updates.bio.trim().slice(0, LIMITS.BIO_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePrivateContact(
  uid: string,
  updates: {
    email: string;
    notifyByEmail: boolean;
    notifyByTicket: boolean;
    preferredContact: ContactPreference;
  },
): Promise<void> {
  const path = `profiles/${uid}/private/contact`;
  try {
    await updateDoc(doc(db, path), {
      email: updates.email.trim().slice(0, LIMITS.EMAIL_MAX),
      notifyByEmail: Boolean(updates.notifyByEmail),
      notifyByTicket: Boolean(updates.notifyByTicket),
      preferredContact: updates.preferredContact,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCatalog(): Promise<{
  categories: PetCategory[];
  pets: PetCatalogItem[];
  fromDatabase: boolean;
}> {
  try {
    const [catSnap, petSnap] = await Promise.all([
      getDocs(query(collection(db, 'pet_categories'), orderBy('sortOrder', 'asc'), limit(30))),
      getDocs(query(collection(db, 'pets'))),
    ]);

    const categories = catSnap.docs.map((d) => ({ ...(d.data() as PetCategory), id: d.id }));
    const dbPets = petSnap.docs.map((d) => ({ ...(d.data() as PetCatalogItem), id: d.id }));

    // Merge Firestore admin additions/overrides onto the complete official pet index
    const mergedMap = new Map<string, PetCatalogItem>();
    for (const basePet of DEFAULT_PETS) {
      mergedMap.set(basePet.id, basePet);
    }
    for (const dbPet of dbPets) {
      const basePet = mergedMap.get(dbPet.id);
      if (basePet) {
        const isLegacyImg =
          !dbPet.imageUrl ||
          dbPet.imageUrl.includes('static.wikia.nocookie.net') ||
          dbPet.imageUrl.startsWith('/src/assets/images/');
        mergedMap.set(dbPet.id, {
          ...basePet,
          ...dbPet,
          imageUrl: isLegacyImg ? basePet.imageUrl : dbPet.imageUrl,
          value: typeof dbPet.value === 'number' ? dbPet.value : (basePet.value ?? 0),
          valueNoPot:
            typeof dbPet.valueNoPot === 'number' ? dbPet.valueNoPot : (basePet.valueNoPot ?? 0),
          valueNeon:
            typeof dbPet.valueNeon === 'number' ? dbPet.valueNeon : (basePet.valueNeon ?? 0),
          valueMega:
            typeof dbPet.valueMega === 'number' ? dbPet.valueMega : (basePet.valueMega ?? 0),
          valueRank: basePet.valueRank ?? dbPet.valueRank,
          origin: basePet.origin || dbPet.origin || '',
          isEgg: basePet.isEgg ?? dbPet.isEgg,
          availability: dbPet.availability || basePet.availability || 'Accepting',
        });
      } else {
        mergedMap.set(dbPet.id, dbPet);
      }
    }
    const mergedPets = Array.from(mergedMap.values()).sort((a, b) => {
      const av = a.value ?? 0;
      const bv = b.value ?? 0;
      if (bv !== av) return bv - av;
      return a.name.localeCompare(b.name);
    });

    return {
      categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      pets: mergedPets,
      fromDatabase: dbPets.length > 0,
    };
  } catch {
    return {
      categories: DEFAULT_CATEGORIES,
      pets: DEFAULT_PETS,
      fromDatabase: false,
    };
  }
}

export async function seedCatalogToFirestore(actorId: string, actorName: string): Promise<void> {
  try {
    const featured = DEFAULT_PETS.filter((p) => p.isPopular).slice(0, 25);
    const batch = writeBatch(db);
    for (const cat of DEFAULT_CATEGORIES) {
      batch.set(doc(db, 'pet_categories', cat.id), {
        id: cat.id,
        name: cat.name,
        description: cat.description || '',
        colorKey: cat.colorKey,
        sortOrder: cat.sortOrder,
      });
    }
    for (const pet of featured) {
      batch.set(doc(db, 'pets', pet.id), {
        name: pet.name,
        rarity: pet.rarity,
        categoryId: pet.categoryId,
        imageUrl: pet.imageUrl || '',
        svgKey: pet.svgKey || 'cat',
        accentColor: pet.accentColor,
        availableAttributes: pet.availableAttributes,
        isPopular: pet.isPopular,
        active: pet.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const logId = safeId('log');
    batch.set(doc(db, 'activity_logs', logId), {
      actorId,
      actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      action: 'catalog_seeded',
      entityType: 'pet',
      entityId: 'catalog',
      summary: `Initialized ${DEFAULT_CATEGORIES.length} categories and ${featured.length} featured pets (full ${DEFAULT_PETS.length}-pet index available).`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pets');
  }
}

export async function saveCatalogPet(
  pet: Omit<PetCatalogItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId: string | null,
  actorId: string,
  actorName: string,
): Promise<string> {
  const petId = existingId || safeId('pet');
  const path = `pets/${petId}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, path), {
        name: pet.name.trim().slice(0, 80),
        rarity: pet.rarity,
        categoryId: pet.categoryId,
        imageUrl: (pet.imageUrl || '').trim().slice(0, 500),
        svgKey: (pet.svgKey || 'cat').trim().slice(0, 64),
        accentColor: pet.accentColor,
        availableAttributes: pet.availableAttributes.slice(0, 10),
        isPopular: Boolean(pet.isPopular),
        active: Boolean(pet.active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), {
        name: pet.name.trim().slice(0, 80),
        rarity: pet.rarity,
        categoryId: pet.categoryId,
        imageUrl: (pet.imageUrl || '').trim().slice(0, 500),
        svgKey: (pet.svgKey || 'cat').trim().slice(0, 64),
        accentColor: pet.accentColor,
        availableAttributes: pet.availableAttributes.slice(0, 10),
        isPopular: Boolean(pet.isPopular),
        active: Boolean(pet.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, 'activity_logs', safeId('log')), {
      actorId,
      actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      action: existingId ? 'pet_updated' : 'pet_created',
      entityType: 'pet',
      entityId: petId,
      summary: `${existingId ? 'Updated' : 'Added'} pet "${pet.name.trim().slice(0, 60)}" (${pet.rarity}).`,
      createdAt: serverTimestamp(),
    });
    return petId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCatalogPet(
  petId: string,
  petName: string,
  actorId: string,
  actorName: string,
): Promise<void> {
  const path = `pets/${petId}`;
  try {
    await deleteDoc(doc(db, path));
    await setDoc(doc(db, 'activity_logs', safeId('log')), {
      actorId,
      actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      action: 'pet_deleted',
      entityType: 'pet',
      entityId: petId,
      summary: `Removed pet "${petName.slice(0, 60)}" from catalog.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadScreenshot(user: User, file: File): Promise<UploadedImage> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please upload a PNG, JPEG, or WebP screenshot.');
  }
  if (file.size > LIMITS.MAX_UPLOAD_BYTES) {
    throw new Error('Screenshot must be smaller than 3 MB.');
  }

  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const token = await user.getIdToken();
  const resp = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      fileName: file.name.slice(0, LIMITS.FILE_NAME_MAX),
      mimeType: file.type,
      dataBase64,
    }),
  });

  const payload = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(payload.error || 'Failed to upload screenshot.');
  }

  return {
    id: safeId('img'),
    fileName: payload.fileName,
    url: payload.url,
    mimeType: payload.mimeType,
    sizeBytes: payload.sizeBytes,
  };
}

export async function createSubmissionWithTicket(params: {
  user: User;
  profile: UserProfile;
  robloxUsername: string;
  contactPreference: ContactPreference;
  email: string;
  notes: string;
  selectedPets: SelectedPetSlot[];
  images: UploadedImage[];
}): Promise<{
  submissionId: string;
  requestNumber: string;
  ticketId: string;
  ticketNumber: string;
}> {
  const { user, profile, robloxUsername, contactPreference, email, notes, selectedPets, images } =
    params;

  if (selectedPets.length === 0) {
    throw new Error('Please select at least one pet before submitting.');
  }

  const submissionId = safeId('sub');
  const ticketId = safeId('tkt');
  const requestNumber = generateCode('BLX');
  const ticketNumber = generateCode('TKT');
  const ownerName = (profile.displayName || user.displayName || 'Player').slice(
    0,
    LIMITS.DISPLAY_NAME_MAX,
  );
  const cleanRoblox = robloxUsername.trim().slice(0, LIMITS.ROBLOX_USERNAME_MAX);
  const cleanNotes = notes.trim().slice(0, LIMITS.NOTES_MAX);

  const summaryPetNames = selectedPets
    .slice(0, 3)
    .map((p) => p.petName)
    .join(', ');
  const extraCount = selectedPets.length > 3 ? ` +${selectedPets.length - 3} more` : '';
  const initialMsgBody = `Submitted ${selectedPets.length} pet${selectedPets.length === 1 ? '' : 's'} (${summaryPetNames}${extraCount}).${
    cleanNotes ? `\n\nNotes: ${cleanNotes}` : ''
  }`.slice(0, LIMITS.MESSAGE_MAX);

  const batch = writeBatch(db);

  // Atomic submission
  batch.set(doc(db, 'pet_submissions', submissionId), {
    requestNumber,
    ownerId: user.uid,
    ownerName,
    robloxUsername: cleanRoblox,
    status: 'New',
    totalPets: selectedPets.length,
    contactPreference,
    notes: cleanNotes,
    ticketId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Selected pets subcollection (first 300 in atomic batch; overflow chunked right after)
  const initialPetBatch = selectedPets.slice(0, 300);
  const overflowPets = selectedPets.slice(300);
  for (const pet of initialPetBatch) {
    const itemId = safeId('item');
    batch.set(doc(db, 'pet_submissions', submissionId, 'items', itemId), {
      ownerId: user.uid,
      petId: pet.petId.slice(0, 128),
      petName: pet.petName.slice(0, 80),
      rarity: pet.rarity,
      categoryId: pet.categoryId.slice(0, 64),
      imageUrl: (pet.imageUrl || '').slice(0, 500),
      svgKey: (pet.svgKey || 'cat').slice(0, 64),
      accentColor: pet.accentColor,
      potion: pet.potion,
      neonType: pet.neonType,
      age: pet.age,
      slotIndex: pet.slotIndex,
      pageIndex: pet.pageIndex,
      createdAt: serverTimestamp(),
    });
  }

  // Screenshot metadata subcollection
  for (const img of images) {
    batch.set(doc(db, 'pet_submissions', submissionId, 'images', img.id), {
      ownerId: user.uid,
      fileName: img.fileName.slice(0, LIMITS.FILE_NAME_MAX),
      url: img.url.slice(0, 300),
      mimeType: img.mimeType,
      sizeBytes: img.sizeBytes,
      createdAt: serverTimestamp(),
    });
  }

  // Atomic linked Support Ticket
  batch.set(doc(db, 'support_tickets', ticketId), {
    ticketNumber,
    submissionId,
    requestNumber,
    ownerId: user.uid,
    ownerName,
    robloxUsername: cleanRoblox,
    subject: `Pet Submission ${requestNumber} (${selectedPets.length} pet${selectedPets.length === 1 ? '' : 's'})`.slice(
      0,
      LIMITS.SUBJECT_MAX,
    ),
    status: 'New',
    priority: 'Normal',
    assignedTo: '',
    totalPets: selectedPets.length,
    lastMessagePreview: initialMsgBody.slice(0, 190),
    lastMessageBy: 'user',
    unreadByAdmin: true,
    unreadByUser: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Initial message in thread
  batch.set(doc(db, 'support_tickets', ticketId, 'messages', safeId('msg')), {
    ticketId,
    senderId: user.uid,
    senderName: ownerName,
    senderRole: 'user',
    body: initialMsgBody,
    createdAt: serverTimestamp(),
  });

  // Copy image metadata into ticket attachments
  for (const img of images) {
    batch.set(doc(db, 'support_tickets', ticketId, 'attachments', safeId('att')), {
      ticketId,
      ownerId: user.uid,
      uploadedBy: user.uid,
      fileName: img.fileName.slice(0, LIMITS.FILE_NAME_MAX),
      url: img.url.slice(0, 300),
      mimeType: img.mimeType,
      sizeBytes: img.sizeBytes,
      createdAt: serverTimestamp(),
    });
  }

  // Notification for user
  batch.set(doc(db, 'notifications', safeId('ntf')), {
    recipientId: user.uid,
    type: 'request_submitted',
    title: `Request ${requestNumber} submitted`,
    message: `Your submission with ${selectedPets.length} pet${selectedPets.length === 1 ? '' : 's'} is now linked to ticket ${ticketNumber}.`,
    referenceId: ticketId,
    isRead: false,
    createdAt: serverTimestamp(),
  });

  // Activity log
  batch.set(doc(db, 'activity_logs', `log_${submissionId}`), {
    actorId: user.uid,
    actorName: ownerName,
    action: 'submission_created',
    entityType: 'submission',
    entityId: submissionId,
    summary: `Submitted ${requestNumber} with ${selectedPets.length} pet${selectedPets.length === 1 ? '' : 's'} (Ticket ${ticketNumber}).`,
    createdAt: serverTimestamp(),
  });

  // Sync user's preferred Roblox username & contact email
  if (cleanRoblox) {
    batch.update(doc(db, 'profiles', user.uid), {
      robloxUsername: cleanRoblox,
      updatedAt: serverTimestamp(),
    });
  }
  batch.update(doc(db, 'profiles', user.uid, 'private', 'contact'), {
    email: email.trim().slice(0, LIMITS.EMAIL_MAX),
    notifyByEmail: contactPreference === 'email' || contactPreference === 'both',
    notifyByTicket: contactPreference === 'ticket' || contactPreference === 'both',
    preferredContact: contactPreference,
    updatedAt: serverTimestamp(),
  });

  try {
    // Overflow pets (>300) go first; the submission only appears once the final batch lands.
    for (let i = 0; i < overflowPets.length; i += 400) {
      const chunk = overflowPets.slice(i, i + 400);
      const extraBatch = writeBatch(db);
      for (const pet of chunk) {
        extraBatch.set(doc(db, 'pet_submissions', submissionId, 'items', safeId('item')), {
          ownerId: user.uid,
          petId: pet.petId.slice(0, 128),
          petName: pet.petName.slice(0, 80),
          rarity: pet.rarity,
          categoryId: pet.categoryId.slice(0, 64),
          imageUrl: (pet.imageUrl || '').slice(0, 500),
          svgKey: (pet.svgKey || 'cat').slice(0, 64),
          accentColor: pet.accentColor,
          potion: pet.potion,
          neonType: pet.neonType,
          age: pet.age,
          slotIndex: pet.slotIndex,
          pageIndex: pet.pageIndex,
          createdAt: serverTimestamp(),
        });
      }
      await extraBatch.commit();
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pet_submissions/${submissionId}`);
  }

  void notifyEmail(ticketId, 'created');
  return { submissionId, requestNumber, ticketId, ticketNumber };
}

export async function fetchSubmissionDetails(submissionId: string): Promise<{
  pets: SubmissionPet[];
  images: SubmissionImage[];
}> {
  try {
    const [itemsSnap, imgsSnap] = await Promise.all([
      getDocs(query(collection(db, 'pet_submissions', submissionId, 'items'))),
      getDocs(query(collection(db, 'pet_submissions', submissionId, 'images'), limit(20))),
    ]);
    const pets = itemsSnap.docs
      .map((d) => ({ ...(d.data() as SubmissionPet), id: d.id }))
      .sort((a, b) => a.pageIndex * 9 + a.slotIndex - (b.pageIndex * 9 + b.slotIndex));
    const images = imgsSnap.docs.map((d) => ({ ...(d.data() as SubmissionImage), id: d.id }));
    return { pets, images };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `pet_submissions/${submissionId}/items`);
  }
}

export async function sendTicketReply(params: {
  ticket: SupportTicket;
  senderId: string;
  senderName: string;
  senderRole: 'user' | 'admin';
  body: string;
  attachment?: UploadedImage | null;
}): Promise<void> {
  const { ticket, senderId, senderName, senderRole, body, attachment } = params;
  const cleanBody = body.trim().slice(0, LIMITS.MESSAGE_MAX);
  if (!cleanBody && !attachment) {
    throw new Error('Please write a message or attach a screenshot.');
  }

  const batch = writeBatch(db);
  const msgId = safeId('msg');
  const msgDoc: Record<string, unknown> = {
    ticketId: ticket.id,
    senderId,
    senderName: senderName.slice(0, LIMITS.DISPLAY_NAME_MAX),
    senderRole,
    body: cleanBody || (attachment ? `Attached screenshot: ${attachment.fileName}` : ''),
    createdAt: serverTimestamp(),
  };
  if (attachment) {
    msgDoc.attachmentUrl = attachment.url.slice(0, 300);
    msgDoc.attachmentName = attachment.fileName.slice(0, LIMITS.FILE_NAME_MAX);
    batch.set(doc(db, 'support_tickets', ticket.id, 'attachments', safeId('att')), {
      ticketId: ticket.id,
      ownerId: ticket.ownerId,
      uploadedBy: senderId,
      fileName: attachment.fileName.slice(0, LIMITS.FILE_NAME_MAX),
      url: attachment.url.slice(0, 300),
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      createdAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'support_tickets', ticket.id, 'messages', msgId), msgDoc);

  const preview = (cleanBody || attachment?.fileName || 'New message').slice(0, 190);
  if (senderRole === 'admin') {
    batch.update(doc(db, 'support_tickets', ticket.id), {
      lastMessagePreview: preview,
      lastMessageBy: 'admin',
      unreadByAdmin: false,
      unreadByUser: true,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'notifications', safeId('ntf')), {
      recipientId: ticket.ownerId,
      type: 'admin_replied',
      title: `Bloxistar replied on ${ticket.ticketNumber}`,
      message: preview.slice(0, 380),
      referenceId: ticket.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'support_tickets', ticket.id), {
      lastMessagePreview: preview,
      lastMessageBy: 'user',
      unreadByAdmin: true,
      unreadByUser: false,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'activity_logs', safeId('log')), {
    actorId: senderId,
    actorName: senderName.slice(0, LIMITS.DISPLAY_NAME_MAX),
    action: senderRole === 'admin' ? 'admin_replied' : 'customer_replied',
    entityType: 'ticket',
    entityId: ticket.id,
    summary: `${senderRole === 'admin' ? 'Admin' : 'Customer'} replied on ${ticket.ticketNumber}.`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `support_tickets/${ticket.id}/messages`);
  }
  void notifyEmail(ticket.id, 'reply');
}

export async function updateTicketAdminFields(params: {
  ticket: SupportTicket;
  adminId: string;
  adminName: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  assignedTo?: string;
}): Promise<void> {
  const { ticket, adminId, adminName, status, priority, assignedTo } = params;
  const batch = writeBatch(db);
  const ticketUpdates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (status !== undefined) ticketUpdates.status = status;
  if (priority !== undefined) ticketUpdates.priority = priority;
  if (assignedTo !== undefined) ticketUpdates.assignedTo = assignedTo.trim().slice(0, 80);

  batch.update(doc(db, 'support_tickets', ticket.id), ticketUpdates);

  if (status !== undefined && status !== ticket.status) {
    batch.update(doc(db, 'pet_submissions', ticket.submissionId), {
      status,
      updatedAt: serverTimestamp(),
    });
    const notifType =
      status === 'Resolved'
        ? 'ticket_resolved'
        : status === 'Waiting for Customer'
          ? 'info_requested'
          : 'status_changed';
    batch.set(doc(db, 'notifications', safeId('ntf')), {
      recipientId: ticket.ownerId,
      type: notifType,
      title: `${ticket.ticketNumber} is now ${status}`,
      message:
        status === 'Waiting for Customer'
          ? 'The Bloxistar team requested additional details in your support ticket.'
          : status === 'Resolved'
            ? 'Your support ticket has been marked as Resolved. You can reopen it anytime.'
            : `Your request ${ticket.requestNumber} status updated to ${status}.`,
      referenceId: ticket.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'activity_logs', safeId('log')), {
    actorId: adminId,
    actorName: adminName.slice(0, LIMITS.DISPLAY_NAME_MAX),
    action: 'ticket_updated',
    entityType: 'ticket',
    entityId: ticket.id,
    summary: `Updated ${ticket.ticketNumber}${status ? ` -> ${status}` : ''}${priority ? ` (${priority})` : ''}.`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `support_tickets/${ticket.id}`);
  }
  if (status !== undefined && status !== ticket.status) void notifyEmail(ticket.id, 'status');
}

export async function reopenTicketByCustomer(
  ticket: SupportTicket,
  actorId: string,
  actorName: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'support_tickets', ticket.id), {
    status: 'In Discussion',
    unreadByAdmin: true,
    unreadByUser: false,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'pet_submissions', ticket.submissionId), {
    status: 'In Discussion',
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'activity_logs', safeId('log')), {
    actorId,
    actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
    action: 'ticket_reopened',
    entityType: 'ticket',
    entityId: ticket.id,
    summary: `Customer reopened ticket ${ticket.ticketNumber}.`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `support_tickets/${ticket.id}`);
  }
  void notifyEmail(ticket.id, 'reply');
}

export async function markTicketReadByUser(ticketId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'support_tickets', ticketId), {
      unreadByUser: false,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking UI sync
  }
}

export async function markTicketReadByAdmin(ticketId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'support_tickets', ticketId), {
      unreadByAdmin: false,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking UI sync
  }
}

export async function addAdminNote(
  ticketId: string,
  authorId: string,
  authorName: string,
  content: string,
): Promise<void> {
  const clean = content.trim().slice(0, LIMITS.ADMIN_NOTE_MAX);
  if (!clean) return;
  const path = `support_tickets/${ticketId}/admin_notes`;
  try {
    await setDoc(doc(db, path, safeId('note')), {
      ticketId,
      authorId,
      authorName: authorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      content: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, path), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.isRead);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  for (const n of unread.slice(0, 40)) {
    batch.update(doc(db, 'notifications', n.id), { isRead: true });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function fetchUserDashboardData(uid: string): Promise<{
  submissions: PetSubmission[];
  tickets: SupportTicket[];
  notifications: AppNotification[];
}> {
  try {
    const [subSnap, tktSnap, ntfSnap] = await Promise.all([
      getDocs(query(collection(db, 'pet_submissions'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'support_tickets'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(50))),
    ]);

    const submissions = subSnap.docs
      .map((d) => ({ ...(d.data() as PetSubmission), id: d.id }))
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    const tickets = tktSnap.docs
      .map((d) => ({ ...(d.data() as SupportTicket), id: d.id }))
      .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
    const notifications = ntfSnap.docs
      .map((d) => ({ ...(d.data() as AppNotification), id: d.id }))
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));

    return { submissions, tickets, notifications };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pet_submissions');
  }
}

export async function fetchAdminDashboardData(): Promise<{
  profiles: UserProfile[];
  submissions: PetSubmission[];
  tickets: SupportTicket[];
  logs: ActivityLog[];
}> {
  try {
    const [profSnap, subSnap, tktSnap, logSnap] = await Promise.all([
      getDocs(collection(db, 'profiles')),
      getDocs(collection(db, 'pet_submissions')),
      getDocs(collection(db, 'support_tickets')),
      getDocs(query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(60))),
    ]);

    const profiles = profSnap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id }));
    const submissions = subSnap.docs
      .map((d) => ({ ...(d.data() as PetSubmission), id: d.id }))
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    const tickets = tktSnap.docs
      .map((d) => ({ ...(d.data() as SupportTicket), id: d.id }))
      .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
    const logs = logSnap.docs
      .map((d) => ({ ...(d.data() as ActivityLog), id: d.id }))
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));

    return { profiles, submissions, tickets, logs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'profiles');
  }
}

export async function fetchTicketMessagesAndMeta(
  ticketId: string,
  includeAdminNotes: boolean,
): Promise<{
  messages: TicketMessage[];
  attachments: TicketAttachment[];
  notes: AdminNote[];
}> {
  try {
    const tasks: Promise<unknown>[] = [
      getDocs(query(collection(db, 'support_tickets', ticketId, 'messages'))),
      getDocs(query(collection(db, 'support_tickets', ticketId, 'attachments'), limit(40))),
    ];
    if (includeAdminNotes) {
      tasks.push(
        getDocs(query(collection(db, 'support_tickets', ticketId, 'admin_notes'), limit(50))),
      );
    }

    const results = (await Promise.all(tasks)) as Awaited<ReturnType<typeof getDocs>>[];
    const messages = results[0].docs
      .map((d) => ({ ...(d.data() as TicketMessage), id: d.id }))
      .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
    const attachments = results[1].docs
      .map((d) => ({ ...(d.data() as TicketAttachment), id: d.id }))
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    const notes = includeAdminNotes
      ? results[2].docs
          .map((d) => ({ ...(d.data() as AdminNote), id: d.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      : [];

    return { messages, attachments, notes };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `support_tickets/${ticketId}/messages`);
  }
}

export function formatRelativeOrDate(
  ts?: { toDate?: () => Date } | null,
): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  const date = ts.toDate();
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(
  ts?: { toDate?: () => Date } | null,
): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Today';
  return ts.toDate().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(
  ts?: { toDate?: () => Date } | null,
): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Now';
  return ts.toDate().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export async function savePetAvailability(params: {
  pet: PetCatalogItem;
  availability: PetAvailability;
  actorId: string;
  actorName: string;
}): Promise<void> {
  const { pet, availability, actorId, actorName } = params;
  const path = `pets/${pet.id}`;
  try {
    const existingSnap = await getDoc(doc(db, path));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, path), {
        availability,
        active: availability !== 'Paused',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), {
        name: pet.name.slice(0, 80),
        rarity: pet.rarity,
        categoryId: pet.categoryId.slice(0, 64),
        imageUrl: (pet.imageUrl || '').slice(0, 500),
        svgKey: (pet.svgKey || 'cat').slice(0, 64),
        accentColor: pet.accentColor,
        availableAttributes: pet.availableAttributes.slice(0, 10),
        isPopular: Boolean(pet.isPopular),
        active: availability !== 'Paused',
        value: pet.value ?? 0,
        valueNoPot: pet.valueNoPot ?? 0,
        valueNeon: pet.valueNeon ?? 0,
        valueMega: pet.valueMega ?? 0,
        availability,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, 'activity_logs', safeId('log')), {
      actorId,
      actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      action: 'availability_updated',
      entityType: 'pet',
      entityId: pet.id,
      summary: `Set "${pet.name}" availability to ${availability}.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePetReferencePrice(params: {
  pet: PetCatalogItem;
  value: number;
  valueNeon: number;
  valueMega: number;
  availability?: PetAvailability;
  actorId: string;
  actorName: string;
}): Promise<void> {
  const { pet, value, valueNeon, valueMega, availability, actorId, actorName } = params;
  const cleanVal = Math.max(0, Math.min(100000, Number(value) || 0));
  const cleanNeon = Math.max(0, Math.min(100000, Number(valueNeon) || 0));
  const cleanMega = Math.max(0, Math.min(100000, Number(valueMega) || 0));
  const nextAvail = availability || pet.availability || 'Accepting';
  const path = `pets/${pet.id}`;
  try {
    const existingSnap = await getDoc(doc(db, path));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, path), {
        value: cleanVal,
        valueNoPot: cleanVal,
        valueNeon: cleanNeon,
        valueMega: cleanMega,
        availability: nextAvail,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), {
        name: pet.name.slice(0, 80),
        rarity: pet.rarity,
        categoryId: pet.categoryId.slice(0, 64),
        imageUrl: (pet.imageUrl || '').slice(0, 500),
        svgKey: (pet.svgKey || 'cat').slice(0, 64),
        accentColor: pet.accentColor,
        availableAttributes: pet.availableAttributes.slice(0, 10),
        isPopular: Boolean(pet.isPopular),
        active: Boolean(pet.active),
        value: cleanVal,
        valueNoPot: cleanVal,
        valueNeon: cleanNeon,
        valueMega: cleanMega,
        availability: nextAvail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, 'activity_logs', safeId('log')), {
      actorId,
      actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      action: 'price_updated',
      entityType: 'pet',
      entityId: pet.id,
      summary: `Updated reference value for "${pet.name}" (${cleanVal} RP / N:${cleanNeon} / M:${cleanMega} · ${nextAvail}).`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPrivateInventory(): Promise<InventoryItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'private_inventory'), limit(250)));
    return snap.docs
      .map((d) => ({ ...(d.data() as InventoryItem), id: d.id }))
      .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'private_inventory');
  }
}

export async function saveInventoryItem(
  item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId: string | null,
  actorId: string,
  actorName: string,
): Promise<string> {
  const itemId = existingId || safeId('inv');
  const path = `private_inventory/${itemId}`;
  const payload = {
    petId: item.petId.slice(0, 128),
    petName: item.petName.trim().slice(0, 80),
    rarity: item.rarity,
    imageUrl: (item.imageUrl || '').slice(0, 500),
    svgKey: (item.svgKey || 'cat').slice(0, 64),
    accentColor: item.accentColor,
    potion: item.potion,
    neonType: item.neonType,
    age: item.age,
    quantity: Math.max(1, Math.min(999, Math.round(Number(item.quantity) || 1))),
    status: item.status as InventoryStatus,
    sourceRequestNumber: (item.sourceRequestNumber || '').trim().slice(0, 32),
    referenceValue: Math.max(0, Math.min(100000, Number(item.referenceValue) || 0)),
    notes: (item.notes || '').trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, path), payload);
    } else {
      await setDoc(doc(db, path), { ...payload, createdAt: serverTimestamp() });
    }
    await setDoc(doc(db, 'activity_logs', safeId('log')), {
      actorId,
      actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      action: existingId ? 'inventory_updated' : 'inventory_added',
      entityType: 'inventory',
      entityId: itemId,
      summary: `${existingId ? 'Updated' : 'Added'} ${payload.quantity}× ${payload.petName} (${payload.status}) in private inventory.`,
      createdAt: serverTimestamp(),
    });
    return itemId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteInventoryItem(
  itemId: string,
  petName: string,
  actorId: string,
  actorName: string,
): Promise<void> {
  const path = `private_inventory/${itemId}`;
  try {
    await deleteDoc(doc(db, path));
    await setDoc(doc(db, 'activity_logs', safeId('log')), {
      actorId,
      actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      action: 'inventory_deleted',
      entityType: 'inventory',
      entityId: itemId,
      summary: `Removed "${petName.slice(0, 60)}" from private inventory.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importSubmissionToInventory(params: {
  submission: PetSubmission;
  petsCatalog: PetCatalogItem[];
  actorId: string;
  actorName: string;
}): Promise<number> {
  const { submission, petsCatalog, actorId, actorName } = params;
  const subItemsSnap = await getDocs(
    query(collection(db, 'pet_submissions', submission.id, 'items'), limit(500)),
  );
  if (subItemsSnap.empty) return 0;

  const catalogMap = new Map<string, PetCatalogItem>();
  petsCatalog.forEach((p) => catalogMap.set(p.id, p));

  const prior = await getDocs(
    query(collection(db, 'private_inventory'), where('sourceRequestNumber', '==', submission.requestNumber)),
  );
  const done = new Set(prior.docs.map((d) => d.id));
  if (prior.docs.some((d) => !d.id.startsWith(`inv_${submission.id}_`))) {
    throw new Error('This request already has inventory records. Review them before adding more.');
  }
  const docs = subItemsSnap.docs
    .filter((d) => !done.has(`inv_${submission.id}_${d.id}`))
    .map((d) => ({ ...(d.data() as SubmissionPet), id: d.id }));
  if (docs.length === 0) return 0;
  for (let i = 0; i < docs.length; i += 400) {
    const batch = writeBatch(db);
    for (const sp of docs.slice(i, i + 400)) {
      const catPet = catalogMap.get(sp.petId);
      const refVal =
        sp.neonType === 'Mega Neon' && (catPet?.valueMega ?? 0) > 0
          ? catPet!.valueMega!
          : sp.neonType === 'Neon' && (catPet?.valueNeon ?? 0) > 0
            ? catPet!.valueNeon!
            : catPet?.value ?? 0;
      batch.set(doc(db, 'private_inventory', `inv_${submission.id}_${sp.id}`), {
        petId: sp.petId.slice(0, 128),
        petName: sp.petName.slice(0, 80),
        rarity: sp.rarity,
        imageUrl: (sp.imageUrl || '').slice(0, 500),
        svgKey: (sp.svgKey || 'cat').slice(0, 64),
        accentColor: sp.accentColor,
        potion: sp.potion,
        neonType: sp.neonType,
        age: sp.age,
        quantity: 1,
        status: 'In Stock',
        sourceRequestNumber: submission.requestNumber.slice(0, 32),
        referenceValue: refVal,
        notes: `Imported from ${submission.requestNumber} (${submission.ownerName})`.slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  await setDoc(doc(db, 'activity_logs', safeId('log')), {
    actorId,
    actorName: actorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
    action: 'inventory_imported',
    entityType: 'inventory',
    entityId: submission.id,
    summary: `Imported ${docs.length} pet${docs.length === 1 ? '' : 's'} from ${submission.requestNumber} into private inventory.`,
    createdAt: serverTimestamp(),
  });
  return docs.length;
}
