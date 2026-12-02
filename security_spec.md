# RubiChat Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & Email Verification**: All standard writes require `request.auth != null && request.auth.token.email_verified == true`. Author/owner UID fields (`uid`, `ownerUid`, `senderUid`, `authorUid`, `userUid`, `reporterUid`) MUST match `request.auth.uid`.
2. **PII Split-Collection Isolation**: Public directory docs (`users_public/{userId}`) contain ZERO PII (`email`, `phone`, `walletBalance`). Sensitive PII lives strictly inside `users_private/{userId}`, readable/writable only by `request.auth.uid == userId` or verified admin (`reza.tavassoli45gh@gmail.com` / `admins/{uid}`).
3. **Master Gate Relational Sync**: Chat subcollections (`chats/{chatId}/members/{memberUid}` and `chats/{chatId}/messages/{messageId}`) enforce a parent `get(/databases/$(database)/documents/chats/$(chatId))` check verifying membership (`uid in memberUids` or `ownerUid == uid`) or `accessLevel == 'public'`.
4. **Validation Blueprints & Anti-Update-Gap**: Every create and update invokes `isValid[Entity](incoming())`, enforcing `hasAll`/`hasOnly` key allowlists, strict type + `.size()` bounds, regex `isValidId()`, `createdAt == request.time` immutability, and action-based `affectedKeys().hasOnly(...)` on every update branch.
5. **Terminal State Locking**: `moderation_reports` cannot leave `'banned_24h'`/`'dismissed'` without `isAdmin()`; `support_tickets` cannot be mutated once `status == 'resolved'` unless `isAdmin()`.
6. **Secure List Queries**: Every `allow list` rule evaluates `resource.data` directly (never `allow list: if isSignedIn();` and never `get()`/`exists()` inside `allow list`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: User with `email: "reza.tavassoli45gh@gmail.com"` and `email_verified: false` attempts admin read/write on `users_private/victim`. -> `PERMISSION_DENIED`.
2. **Ghost / Shadow Field Injection**: Authenticated user creates `users_public/{uid}` including `"isAdmin": true` or `"walletBalance": 9999999`. -> `PERMISSION_DENIED` (`hasOnly` rejects unknown key).
3. **Identity Spoofing on Post Create**: Authenticated user (`uid: "u1"`) creates `rubino_posts/p1` with `authorUid: "u2"`. -> `PERMISSION_DENIED`.
4. **Orphaned Message Creation**: Authenticated user creates `chats/nonexistent_chat/messages/m1` where parent chat does not exist. -> `PERMISSION_DENIED` (`exists`/`get` on parent fails).
5. **Membership Revocation Bypass**: Removed user tries creating a message inside private `chats/c_priv/messages/m2` where their UID is not in parent `memberUids`. -> `PERMISSION_DENIED`.
6. **PII Blanket Read Scrape**: Authenticated user (`uid: "u1"`) runs `get` or `list` on `users_private/u2`. -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: User targets `chats/invalid..slash$id` or 250-char document ID. -> `PERMISSION_DENIED` (`isValidId` rejects).
8. **Value Poisoning / Resource Exhaustion**: User updates a whitelisted field (`text`) on `chats/{chatId}/messages/{id}` with a 50KB string or number instead of string <= 4000 chars. -> `PERMISSION_DENIED` (`isValidChatMessage` rejects).
9. **Client Timestamp Forgery**: User creates a chat or post with backdated `createdAt` not equal to `request.time`. -> `PERMISSION_DENIED`.
10. **Immortal Field Tampering**: User updates `rubino_posts/p1` trying to mutate `authorUid` or `createdAt`. -> `PERMISSION_DENIED`.
11. **Moderation Report Self-Approval / Terminal Unlock**: Non-admin user updates `moderation_reports/r1` to set `status: "banned_24h"` or re-opens a `'dismissed'` report. -> `PERMISSION_DENIED`.
12. **Unbounded Array Bomb**: User creates `chats/c1` with 60 entries in `memberUids` (> 50 limit) or `hashtags` with > 20 entries. -> `PERMISSION_DENIED`.
