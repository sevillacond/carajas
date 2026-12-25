# Security Specification — Conecta Carajás | OctoCommunity

## 1. Data Invariants
1. A booking (`bookings/{bookingId}`) cannot exist without an authenticated, email-verified `userId == request.auth.uid`, valid `communityId`, `idempotencyKey`, and `quantity >= 1`.
2. Users cannot self-assign privileged RBAC roles (`admin`, `superadmin`, `transport_manager`, `moderator`, `driver`) or mark themselves `verified: true` on `users/{userId}` or `providers/{providerId}`.
3. PII (`users/{userId}`, `users/{userId}/dependents/{id}`, `bookings/{bookingId}`, `notifications/{id}`, `tickets/{id}`) is strictly isolated to the owner or verified administrators/authorized operators.
4. `audit_logs/{logId}` is strictly append-only (no client update or delete) and readable only by administrators.
5. Terminal booking states (`cancelada`, `concluida`, `expirada`) cannot be reopened by regular users.
6. All document IDs obey `^[a-zA-Z0-9_\-]+$` with max length 128.
7. Every string and list enforces explicit size bounds; client-provided shadow fields are rejected via `hasOnly()`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Role Escalation on Signup**: `POST /users/{uid}` with `roles: ["superadmin"]`.
2. **Email Spoofing**: Admin request with `email: "sevillacond@gmail.com"` and `email_verified: false`.
3. **Cross-User PII Read**: `GET /users/{otherUid}` as non-admin resident.
4. **Booking Identity Spoofing**: `POST /bookings/{id}` with `userId: "victimUid"`.
5. **Shadow Ghost Field Injection**: `POST /posts/{id}` adding `pinned: true, isAdminApproved: true`.
6. **Negative Seat Overflow**: `POST /bookings/{id}` with `quantity: -5`.
7. **Unauthenticated List Scrape**: `LIST /bookings` without authentication.
8. **Post Author Spoofing**: `POST /posts/{id}` with `authorId: "otherUser"`.
9. **Terminal State Reopen**: `UPDATE /bookings/{canceledId}` changing `status` back to `"confirmada"` as non-admin.
10. **Provider Unconsented PII**: `POST /providers/{id}` with `consentConfirmed: false` or `verified: true`.
11. **ID Poisoning**: `POST /tickets/{'a'.repeat(500)}`.
12. **Audit Log Tampering**: `UPDATE` or `DELETE /audit_logs/{logId}` by any non-admin (or any client).
