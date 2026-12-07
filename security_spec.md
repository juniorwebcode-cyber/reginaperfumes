# Security Specification — Regina Perfumes

## 1. Data Invariants
1. **Default Deny**: Every unspecified Firestore path is rejected by the catch-all rule.
2. **Product Integrity**: Every product document must have valid `id`, `name`, `category` in `['Feminino', 'Masculino', 'Unissex']`, non-negative prices and stock counts, and bounded string lengths. Only verified admins may create, update, or delete products.
3. **Order Ownership & PII Isolation**: Orders contain customer PII (`customerName`, `customerPhone`, `addressSummary`). Only the owning authenticated user (`customerUid == request.auth.uid`) or a verified admin may read an order or its `items` subcollection.
4. **Master Gate on Order Items**: Access to `/orders/{orderId}/items/{itemId}` checks the parent `/orders/{orderId}` document via `get()`.
5. **Temporal Integrity & Immutability**: Order `createdAt` and `customerUid` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Admin Isolation**: `/admins/{uid}` documents cannot be self-created or modified by non-admin users.
7. **Coupon Integrity**: Coupon definitions are readable and writable only by verified admins so discount catalogs cannot be scraped.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Creation**: `create /products/p1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Product**: `create /products/p2` with valid fields + `extraShadow: true` -> `PERMISSION_DENIED`.
3. **Oversized Product Name**: `create /products/p3` with `name` of 500 chars -> `PERMISSION_DENIED`.
4. **Invalid Category Enum**: `create /products/p4` with `category: "Other"` -> `PERMISSION_DENIED`.
5. **Email Spoofing Admin Check**: `create /products/p5` with `email: "juniorwebcode@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
6. **Self-Assigned Admin Escalation**: Non-admin authenticated user attempts `setDoc /admins/{uid}` -> `PERMISSION_DENIED`.
7. **PII Leak via Order Get**: Authenticated User B attempts `get /orders/orderOwnedByUserA` -> `PERMISSION_DENIED`.
8. **Query Scraping Orders**: Authenticated User B attempts `list /orders` without matching `customerUid == request.auth.uid` -> `PERMISSION_DENIED`.
9. **Identity Spoofing on Order Create**: User A attempts `create /orders/o1` with `customerUid: "userB"` -> `PERMISSION_DENIED`.
10. **Client-Forged Timestamp on Order**: User A attempts `create /orders/o2` with `createdAt: "2020-01-01"` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Terminal State Bypass on Order**: Non-admin user attempts to change order `status` from `Pendente` to `Entregue` -> `PERMISSION_DENIED`.
12. **ID Poisoning**: Write to `/products/invalid id with spaces and $$$` -> `PERMISSION_DENIED`.
