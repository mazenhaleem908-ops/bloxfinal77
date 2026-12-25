# Bloxistar Firestore Security Specification

## 1. Data Invariants
1. A `Profile` document belongs exclusively to `uid == request.auth.uid`, and its `role` cannot be escalated to `'admin'` by a non-admin.
2. PII (`email`, notification preferences) is strictly isolated inside `/profiles/{uid}/private/contact` and readable/writable only by the owning user or a verified admin.
3. Every `PetSubmission` must set `ownerId == request.auth.uid`, `status == 'New'`, server timestamp `createdAt == request.time`, and atomically create a linked `SupportTicket` verified via `existsAfter()`.
4. `SubmissionPet` and `SubmissionImage` records must match the parent submission's `ownerId`.
5. Every `SupportTicket` is readable and replyable strictly by its `ownerId` or a verified admin. Non-admins cannot jump to closed/resolved states or edit `priority` / `assignedTo`.
6. Customers can reopen only their own `Closed` or `Resolved` tickets (setting `status` back to `'In Discussion'`).
7. `/support_tickets/{ticketId}/admin_notes/{noteId}` is strictly inaccessible to non-admins.
8. `Pet` and `PetCategory` collections are readable by anyone for catalog browsing, and writable strictly by verified admins.
9. `Notification` records can only be read by `recipientId == request.auth.uid` (or admin) and customers may only toggle `isRead`.
10. `ActivityLog` records are readable strictly by verified admins.
11. All document IDs are hardened with `isValidId()`, strings enforce `.size()` bounds, and timestamps enforce `request.time`.

## 2. Dirty Dozen Attack Payloads
1. **Identity Spoofing on Profile Create**: `{ "uid": "otherUser", "displayName": "Hacker", "role": "admin", "createdAt": "REQUEST_TIME", "updatedAt": "REQUEST_TIME" }` -> DENIED
2. **Role Escalation Update**: `{ "role": "admin" }` on `/profiles/{myUid}` -> DENIED
3. **Unverified Admin Email Spoof**: Request with `token.email == "mazenhaleem908@gmail.com"` and `token.email_verified == false` reading `/activity_logs` -> DENIED
4. **PII Cross-User Read**: User A calling `get('/profiles/userB/private/contact')` -> DENIED
5. **Shadow Ghost Field on Submission**: Submission payload containing `{ ..., "isVerified": true }` -> DENIED
6. **Orphan Submission (Missing Ticket)**: Creating `/pet_submissions/sub1` without atomically creating `/support_tickets/tkt1` -> DENIED
7. **Status Shortcut by Customer**: Customer updating `/support_tickets/{id}` with `{ "status": "Resolved" }` -> DENIED
8. **Admin Note Snooping**: Customer calling `get('/support_tickets/{id}/admin_notes/n1')` -> DENIED
9. **Spoofed Admin Message Role**: Customer creating message with `{ "senderRole": "admin", "senderId": "myUid", ... }` -> DENIED
10. **Blanket List Scraping**: User A listing `/pet_submissions` without `where('ownerId', '==', uidA)` -> DENIED
11. **Resource Poisoning ID**: Writing document with 200-char ID or invalid characters (`foo$bar`) -> DENIED
12. **Client Timestamp Forgery**: Creating submission with backdated `createdAt: Timestamp(2020-01-01)` -> DENIED

## 3. Master Relationships
- `profiles/{uid}` owns `profiles/{uid}/private/contact`.
- `pet_submissions/{submissionId}` owns `items/{itemId}` and `images/{imageId}`.
- `support_tickets/{ticketId}` owns `messages/{messageId}`, `attachments/{attachmentId}`, and `admin_notes/{noteId}` (admin-only).
- `pet_submissions/{submissionId}.ticketId` links 1:1 with `support_tickets/{ticketId}.submissionId`.
