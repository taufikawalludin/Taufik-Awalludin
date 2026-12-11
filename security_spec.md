# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **PII Isolation**: Customer names (`picName`), phone numbers (`picPhone`), and team details reside strictly in `/bookings/{bookingId}` which can only be read or listed by the owning `ownerUid` or a verified admin (`isAdmin()`). Public availability checks use `/availabilitySlots/{slotId}` which contains zero PII.
2. **Identity Integrity**: On `bookings` creation by a non-admin user, `ownerUid` MUST strictly equal `request.auth.uid` and `request.auth.token.email_verified == true`.
3. **Referential & Atomic Integrity**: Every `/bookings/{bookingId}` MUST reference an existing `/courts/{courtId}`. Creating a booking by a customer MUST atomically create the corresponding `/availabilitySlots/{slotId}` (`existsAfter`) or be executed by an admin.
4. **Immutable Fields**: `createdAt`, `ownerUid`, and `bookingCode` are immutable after document creation.
5. **Terminal State Locking**: Once a booking reaches `matchStatus == 'completed'` or `matchStatus == 'cancelled'`, non-admin users cannot update it.
6. **Temporal Integrity**: `createdAt` and `updatedAt` MUST match `request.time`.
7. **Strict Key & Size Limits**: Every document write validates exact allowed keys via `hasAll` / `hasOnly` (create) and `affectedKeys().hasOnly(...)` (update), and bounds all string lengths and array sizes.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Booking Create**: Calling `create` on `/bookings/b1` without `request.auth` -> `PERMISSION_DENIED`.
2. **Identity Spoofing**: Signed-in customer creates `/bookings/b2` with `ownerUid: "other_user_uid"` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Signed-in user with `email_verified: false` tries to create `/bookings/b3` -> `PERMISSION_DENIED`.
4. **Spoofed Admin Email**: User with `email: "taufikawall2007@gmail.com"` and `email_verified: false` tries to write `/courts/c1` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Customer creates `/bookings/b4` with extra field `isAdminOverride: true` -> `PERMISSION_DENIED`.
6. **Self-Privilege Escalation**: Customer tries to write `/admins/{myUid}` with `role: "admin"` -> `PERMISSION_DENIED`.
7. **Blanket List Scraping on PII**: Non-admin user tries `list` on `/bookings` without `where('ownerUid', '==', uid)` -> `PERMISSION_DENIED`.
8. **Cross-User PII Get**: Non-admin user tries `get` on `/bookings/other_booking` -> `PERMISSION_DENIED`.
9. **ID Poisoning (Oversized Document ID)**: Creating `/bookings/<200-char-id>` or `/bookings/bad$id` -> `PERMISSION_DENIED`.
10. **Value Poisoning / Unbounded String**: Updating `teamName` with a 5,000-character string -> `PERMISSION_DENIED`.
11. **Terminal State Mutation**: Non-admin tries to change a `cancelled` booking back to `upcoming` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Creating a booking with `createdAt` set to a past client `Timestamp` instead of `serverTimestamp()` (`request.time`) -> `PERMISSION_DENIED`.
