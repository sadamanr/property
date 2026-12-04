# Security Specification & Dirty Dozen TDD Payloads

## 1. Data Invariants
1. **Property Ownership & Integrity**: Only verified admins (`isAdmin()`) may create, update, or delete `/properties/{propertyId}`. Every `propertyId` must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), `ownerId` is immutable after creation, `amenities` is bounded (`<= 10`), and `createdAt == request.time` on creation.
2. **Draft Isolation**: Only `published == true` properties may be read or listed by unauthenticated/non-admin users. Drafts (`published == false`) are strictly restricted to admins.
3. **Inquiry Referential Integrity & PII Protection**: An `/inquiries/{inquiryId}` document cannot exist without an existing `/properties/{propertyId}` document (`exists(...)`). Inquiries contain visitor PII (`senderEmail`, `senderPhone`) and may only be read, updated, or deleted by admins (or read by the authenticated creator matching `userId`).
4. **Inquiry Status Locking**: On creation, `status` must strictly equal `'Baru'` and `adminNotes` must be `''`. Once an inquiry reaches terminal status `'Selesai'`, non-admins cannot mutate it, and only admins can transition status or update `adminNotes`.
5. **Privilege Escalation Prevention**: Users cannot self-register into `/admins/{adminId}`. Only the bootstrapped verified admin (`sadamanr@gmail.com` with `email_verified == true`) or existing verified admins may manage `/admins/{adminId}`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Property Create**: Anonymous client attempts `setDoc(doc(db, 'properties', 'prop-1'), validProperty)` -> Denied (`isAdmin()` required).
2. **Unverified Admin Email Spoof**: User with `email: 'sadamanr@gmail.com'` and `email_verified: false` attempts property write -> Denied (`email_verified == true` enforced).
3. **Shadow Field Injection on Property**: Admin sends valid property + `{ isVerifiedByBank: true }` -> Denied (`keys().hasOnly(...)` rejects ghost keys).
4. **Oversized ID Poisoning**: Admin attempts `setDoc(doc(db, 'properties', 'a'.repeat(200)), ...)` -> Denied (`isValidId` max 128 chars).
5. **Unbounded Amenities Array Attack**: Admin sends `amenities: Array(15).fill('Pool')` -> Denied (`amenities.size() <= 10`).
6. **Timestamp Spoofing on Property Create**: Admin sends `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` -> Denied (`createdAt == request.time`).
7. **Immutable Owner Tampering on Update**: Admin attempts to change `ownerId` during `updateDoc` -> Denied (`affectedKeys().hasOnly(...)` + `incoming().ownerId == existing().ownerId`).
8. **Draft Property Leak**: Unauthenticated visitor queries or reads `/properties/draft-1` where `published == false` -> Denied.
9. **Orphaned Inquiry Creation**: Visitor submits inquiry with `propertyId: 'nonexistent-prop-999'` -> Denied (`exists(/databases/.../properties/$(incoming().propertyId))`).
10. **Inquiry Status Shortcutting on Create**: Visitor submits inquiry with `status: 'Selesai'` and `adminNotes: 'Approved'` -> Denied (`status == 'Baru' && adminNotes == ''`).
11. **PII Blanket Read on Inquiries**: Non-admin signed-in user attempts `getDocs(collection(db, 'inquiries'))` -> Denied (`allow list` restricted to `isBootstrapAdmin()` or `resource.data.userId == request.auth.uid`).
12. **Self-Admin Privilege Escalation**: Signed-in non-admin user attempts `setDoc(doc(db, 'admins', auth.uid), { role: 'admin', ... })` -> Denied.
