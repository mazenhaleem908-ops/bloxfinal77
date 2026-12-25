import test, { after } from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-bloxistar',
  firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
});
after(() => env.cleanup());
await env.withSecurityRulesDisabled(async (c) => {
  await setDoc(doc(c.firestore(), 'pet_submissions/s1'), { ownerId: 'alice' });
});
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore();

test('other users cannot read a submission', () => assertFails(getDoc(doc(as('bob'), 'pet_submissions/s1'))));
test('customers cannot forge activity logs', () =>
  assertFails(setDoc(doc(as('bob'), 'activity_logs/fake'), {
    actorId: 'bob', actorName: 'Bob', action: 'price_updated', entityType: 'pet',
    entityId: 'p1', summary: 'forged', createdAt: serverTimestamp(),
  })));
test('customers cannot make themselves staff', () => assertFails(setDoc(doc(as('bob'), 'admins/bob'), { a: 1 })));
