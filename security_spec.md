# Security Specification & Payload-First TDD (`خزانة المصطلحات`)

## 1. Data Invariants
1. Public catalog collections (`disciplines`, `terms`, `scholars`, `books`) are readable by everyone, and writable ONLY by verified admins (`email_verified == true` AND either bootstrapped admin email `kbentah26@gmail.com` or document exists in `/admins/{uid}`).
2. Public comments (`/terms/{termId}/comments/{commentId}`) MUST reference an existing parent term (`exists(/databases/$(database)/documents/terms/$(termId))`), MUST NOT contain PII fields like `email`, and `authorId` MUST equal `request.auth.uid` on create and remain immutable on update.
3. Private personal notes (`/users/{userId}/termNotes/{termId}`), bookmarks (`/users/{userId}/bookmarks/{termId}`), and user profiles (`/users/{userId}/profile/{docId}`) are strictly isolated to `isOwner(userId)` (no cross-user reads or blanket `isSignedIn()` reads).
4. Every document ID validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).
5. Every `create` and `update` invokes its standalone `isValid[Entity]()` helper enforcing strict keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), type checks, size caps, and bounded arrays (`breakdown <= 25`, `tags <= 10`, `notableWorks <= 15`, `keyTopics <= 12`).
6. Timestamps (`createdAt`, `updatedAt`) MUST equal `request.time` on creation/modification; `createdAt`, `authorId`, `userId`, and `termId` are immutable after creation.
7. All write operations require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Non-admin term creation**: Regular verified user attempts `POST /terms/fake-term`. Expected: `PERMISSION_DENIED`.
2. **Unverified admin spoof**: User with matching admin email but `email_verified: false` attempts `DELETE /terms/salah-arkan`. Expected: `PERMISSION_DENIED`.
3. **Shadow field injection on comment**: User sends `{ termId, authorId, authorName, content, createdAt, updatedAt, isVerified: true }`. Expected: `PERMISSION_DENIED`.
4. **Comment identity spoofing**: User A creates a comment with `authorId: "user-b"`. Expected: `PERMISSION_DENIED`.
5. **Orphan comment**: User creates comment under `/terms/nonexistent-term/comments/c1`. Expected: `PERMISSION_DENIED`.
6. **Cross-user private note read**: User A calls `get` or `list` on `/users/user-b/termNotes`. Expected: `PERMISSION_DENIED`.
7. **ID poisoning**: User writes to `/users/{uid}/termNotes/` with a 500-char ID or invalid characters (`../bad`). Expected: `PERMISSION_DENIED`.
8. **Value poisoning on note update**: User updates `note` with a 5000-character string or non-string boolean. Expected: `PERMISSION_DENIED`.
9. **Timestamp forgery**: User sets `createdAt` to a client-chosen past date on comment create. Expected: `PERMISSION_DENIED`.
10. **Immutable field tampering**: User updates own comment changing `authorId` or `createdAt`. Expected: `PERMISSION_DENIED`.
11. **Array overflow on term**: Admin attempts to store 40 items in `breakdown` or 15 items in `tags`. Expected: `PERMISSION_DENIED`.
12. **PII leak attempt**: User A reads `/users/user-b/profile/info`. Expected: `PERMISSION_DENIED`.
