# Security Specification — MomDadPintar Grows Digital

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`match /{document=**} { allow read, write: if false; }`).
2. **Email Verification Gate**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Verification Code Enforcement**: A non-admin user can only mark `users/{uid}.isVerified = true` when referencing an existing, active `verificationCodes/{codeId}` whose `usedCount < maxUses` (or `maxUses == 0`).
4. **No Code Enumeration**: Regular users can `get` a single code by exact ID to verify it, but `list` on `verificationCodes` is strictly limited to `isAdmin()`.
5. **PII Isolation**: `users/{userId}` and `accessLogs/{logId}` contain emails/phones; `get` is restricted to `owner || isAdmin()`, and `list` is restricted to `isAdmin()` (or `resource.data.userId == request.auth.uid` for `accessLogs` and `userStats`).
6. **Privilege Escalation Block**: Users cannot set `role: 'admin'`, modify `status`, or insert shadow fields in `users/{userId}`.
7. **Master Gate & Referential Integrity**: `apps/{appId}/userStats/{userId}`, `apps/{appId}/reviews/{reviewId}`, and `accessLogs/{logId}` verify that parent `/apps/{appId}` exists.
8. **Immutable Audit & Creation Fields**: `createdAt`, `firstOpenedAt`, `openedAt`, `uid`, `userId`, `appId`, and `createdBy` cannot be altered after creation; `accessLogs` cannot be updated by anyone.
9. **Temporal Integrity**: All `createdAt`, `updatedAt`, `openedAt`, and `lastOpenedAt` fields must match `request.time`.
10. **Strict Array & String Bounds**: Every string validates `.size()` and IDs match `^[a-zA-Z0-9_\-]+$`; `features` array is bounded to `<= 10` items.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: Regular user creates `users/{uid}` with `role: "admin"`.
2. **Fake Verification Code**: Regular user sets `isVerified: true` with `verifiedCode: "FAKECODE"` that does not exist or is inactive.
3. **Ghost / Shadow Field Injection**: User updates `users/{uid}` adding extra field `isSuperAdmin: true`.
4. **Cross-User PII Read**: Non-admin User A tries to `get` `users/userB`.
5. **Blanket User List Scrape**: Non-admin tries to `list` `/users`.
6. **Verification Code Enumeration**: Non-admin tries to `list` `/verificationCodes`.
7. **Email Spoofing (Unverified Token)**: Request with `email: "roysqaribillamhu@gmail.com"` but `email_verified: false` attempts admin write on `/apps`.
8. **Non-Admin App Creation**: Verified member tries to `create` a document in `/apps`.
9. **Value Poisoning on App Open Increment**: Verified member tries to update `apps/{appId}` setting `openCount: 99999` (jumping more than +1) or changing `url`.
10. **Orphaned Access Log**: Verified member tries to create `accessLogs/{logId}` pointing to non-existent `appId: "does_not_exist"`.
11. **Backdated Timestamp Injection**: User submits `createdAt` or `openedAt` different from `request.time`.
12. **ID Poisoning**: User attempts write to `/apps/a*200_invalid$$$` exceeding 128 chars or containing invalid symbols.
