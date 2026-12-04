/**
 * Security Rule Verification Payloads ("Dirty Dozen")
 * Reference test suite documenting expected PERMISSION_DENIED outcomes against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'properties' | 'inquiries' | 'admins';
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Property Create',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { title: 'Unauthorized Villa', ownerId: 'anon' },
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { authEmail: 'sadamanr@gmail.com', email_verified: false },
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Property',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { title: 'Villa Menteng', isVerifiedByBank: true },
  },
  {
    id: 4,
    name: 'Oversized ID Poisoning',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { docIdLength: 200 },
  },
  {
    id: 5,
    name: 'Unbounded Amenities Array Attack',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { amenitiesCount: 15 },
  },
  {
    id: 6,
    name: 'Timestamp Spoofing on Property Create',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 7,
    name: 'Immutable Owner Tampering on Update',
    collection: 'properties',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker-uid' },
  },
  {
    id: 8,
    name: 'Draft Property Leak',
    collection: 'properties',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { published: false },
  },
  {
    id: 9,
    name: 'Orphaned Inquiry Creation',
    collection: 'inquiries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { propertyId: 'nonexistent-prop-999' },
  },
  {
    id: 10,
    name: 'Inquiry Status Shortcutting on Create',
    collection: 'inquiries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Selesai', adminNotes: 'Approved' },
  },
  {
    id: 11,
    name: 'PII Blanket Read on Inquiries',
    collection: 'inquiries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'guest' },
  },
  {
    id: 12,
    name: 'Self-Admin Privilege Escalation',
    collection: 'admins',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'admin', email: 'attacker@example.com' },
  },
];
