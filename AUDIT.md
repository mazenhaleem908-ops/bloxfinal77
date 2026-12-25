# Bloxistar audit (24 Dec 2026)

Scope: rules, server, data layer and config were reviewed; UI pages were only spot-checked. Catalog data was not reviewed.

## Fixed in this pass
- [x] Critical: customer submissions with screenshots were rejected by rules (attachment `get()` on a ticket created in the same batch).
- [x] Critical: request details loaded only 50 pets.
- [x] High: owners could add pets or images to a submission after review.
- [x] High: any verified user could write arbitrary activity logs.
- [x] High: tickets and submissions could be linked across owners.
- [x] High: any admin could add or remove admins (now the owner account only).
- [x] High: user attachments accepted any https URL (tracking/phishing).
- [x] High: submissions over 300 pets could be left partial.
- [x] High: admin stats used an arbitrary 100 records; logs were not the latest.
- [x] Medium: inventory import could duplicate; pet overrides and messages were truncated.
- [x] Medium: no upload rate limit; body parsed before auth; `npm start` ran in dev mode.

## Open
- [ ] Critical: screenshots are on local disk (lost on redeploy/restart on ephemeral hosts). Move to private Cloud Storage.
- [ ] High: screenshot URLs are readable by anyone who has the link.
- [ ] High: no rate limit on Firestore writes (tickets, messages, submissions); needs server functions/App Check.
- [ ] Medium: admin email is hard-coded; `profiles.role` shows admin UI without rules access.
- [ ] Medium: admin lists now read whole collections; needs server-side pagination and aggregate counts.
- [ ] Medium: no idempotency key across submit retries; failed >300-pet attempts leave hidden orphan items.
- [ ] Medium: no URL routing, so no deep links, back button or SEO.
- [ ] Not started: phases 4-8 and backups.

## Database changes
No migration and no data deleted. New IDs: `log_<submissionId>`, `inv_<submissionId>_<itemId>`.
Requests with existing (old-ID) inventory records are now refused on re-import.

## Deploy
1. Back up Firestore and the `uploads/` folder.
2. `npm install && npm run lint && npm test && npm run build`
3. Rules tests: `npm i -D @firebase/rules-unit-testing firebase-tools && npm run test:rules`
4. Deploy app and rules together (old clients' submission logs are rejected by the new rules):
   `firebase deploy --only firestore --project tera-framework-54flp`, then `npm start`.
