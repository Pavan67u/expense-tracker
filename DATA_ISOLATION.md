# Data Isolation & Account Separation

## ✅ Current Security Implementation

Security foundations are implemented, and final enforcement work is in progress.

### Progress Snapshot (11 Apr 2026)

- ✅ Backend authentication middleware is active for all `/api/*` routes
- ✅ Clerk token verification and `req.auth` injection are implemented
- ✅ Ownership validation helpers exist in all route modules
- ✅ Web app has Clerk token wiring for authenticated API calls
- ✅ Mobile app has authenticated fetch wrapper and Clerk token wiring
- ⚠️ Several mutation endpoints still depend on `user_id` from request body
- ⚠️ Web and mobile clients still send `user_id` in many create/update/delete payloads
- ⚠️ End-to-end isolation tests are not yet comprehensive across all resources

### Backend Authentication (NEW)
- **Authentication Middleware** (`backend/mid/auth.js`):
  - Verifies Clerk token on every API request
  - Extracts authenticated `user_id` from Clerk session
  - Injects `req.auth.userId` into all route handlers
  - Returns 401 if token missing or invalid
  - Returns 403 if user tries to access another user's data

### Route Protection
- **Transactions** (`/api/transactions/:userId`):
  - Validates that request user_id matches authenticated user
  - Prevents user A from accessing user B's transactions
  - Returns 403 Forbidden if mismatch detected

- **Other routes** (Budgets, Debts, Savings, Bills, Preferences, Rules):
  - `validateUserOwnership()` is present and used in route handlers
  - Read paths are mostly protected
  - Some write paths still trust `user_id` from request body and must be hardened

### Data Flow Per Account (ISOLATED)

```
User A (Clerk ID: user_A123)
  ↓ Logs in with credentials
  ↓ Gets Clerk token
  ↓ Sends Bearer Token + "GET /api/transactions/user_A123"
  ↓ Backend validates token matches user_A123
  ✅ Returns User A's transactions ONLY

User B (Clerk ID: user_B456)
  ↓ Logs in with credentials
  ↓ Gets Clerk token
  ↓ Sends Bearer Token + "GET /api/transactions/user_B456"
  ↓ Backend validates token matches user_B456
  ✅ Returns User B's transactions ONLY
  
Attacker tries: "GET /api/transactions/user_B456" (with user_A token)
  ↓ Backend checks: user_A token ≠ user_B456
  ❌ Returns 403 Forbidden
```

---

## 🔧 Implementation Plan

### Phase 1: Backend Ownership Hardening (Priority: High)

Goal: Remove trust in client-sent `user_id` for all mutations.

- [x] In all mutation handlers, derive effective user from `req.auth.userId`
- [x] Keep optional payload `user_id` only for transition, and reject mismatches with 403
- [x] Update SQL writes to use authenticated user id, not body user id
- [x] Add explicit ownership checks in `backend/routes/transactions.js` create/update/delete paths
- [x] Align this pattern across:
  - [x] `backend/routes/transactions.js`
  - [x] `backend/routes/budgets.js`
  - [x] `backend/routes/debts.js`
  - [x] `backend/routes/savings.js`
  - [x] `backend/routes/bills.js`
  - [x] `backend/routes/rules.js`

Recommended route pattern:
```javascript
const authUserId = String(req.auth?.userId);
const payloadUserId = req.body?.user_id ? String(req.body.user_id) : null;

if (payloadUserId && payloadUserId !== authUserId) {
  return res.status(403).json({ error: 'Forbidden: Cannot access other users data' });
}

const effectiveUserId = authUserId;
```

### Phase 2: Client Contract Cleanup (Priority: High)

Goal: Stop sending `user_id` in write payloads from clients.

- [x] Web: remove `user_id` from write payload types and API helpers in `web/clearview-finance/src/lib/api.ts`
- [x] Web: update pages that call create/update/delete APIs to use new payload shape
- [x] Mobile: remove `user_id` from JSON bodies in screens/hooks that perform writes
- [x] Keep read endpoints using path user id only where backend ownership checks remain enforced

### Phase 3: Verification & Security Tests (Priority: High)

Goal: Prove isolation guarantees for every resource.

- [x] Add/expand integration tests for 401/403/200 flows for each route group
- [x] Add cross-user write-attempt tests (POST/PUT/PATCH/DELETE)
- [ ] Execute manual smoke tests for mobile + web against authenticated backend
- [ ] Verify logs capture forbidden attempts with enough context for auditing

Implemented test suite:
- `backend/tests/data-isolation.test.js`
- Run command: `cd backend && npm test`
- Latest run: 9 passing, 0 failing

### Phase 4: Cleanup & Documentation (Priority: Medium)

Goal: Remove legacy assumptions and keep docs accurate.

- [ ] Remove transitional body `user_id` support once clients are migrated
- [ ] Update API docs to mark authenticated identity as single source of truth
- [ ] Add a short migration note for frontend/mobile teams
- [ ] Update this document checklist to final completed state

---

## 🧪 How to Test Data Isolation

### Test 1: Unauthorized Access (No Token)
```bash
curl -X GET http://localhost:5001/api/transactions/2
# Should return: { error: "Unauthorized: No token provided" }
# Status: 401
```

### Test 2: Forbidden Cross-User Access
```bash
# Get token for User A
TOKEN_A=$(get_clerk_token_for_user_a)

# Try to access User B's data with User A's token
curl -X GET http://localhost:5001/api/transactions/2 \
  -H "Authorization: Bearer $TOKEN_A"
# Should return: { error: "Forbidden: Cannot access other users data" }
# Status: 403
```

### Test 3: Authorized Access (Correct User)
```bash
# Get token for User 2 (if available)
TOKEN=$(get_clerk_token)

# Access own data
curl -X GET http://localhost:5001/api/transactions/2 \
  -H "Authorization: Bearer $TOKEN"
# Should return: [{ transaction data }]
# Status: 200
```

---

## 📋 Security Checklist

- [x] Authentication middleware verifies Clerk tokens
- [x] Ownership validation helpers are implemented across route modules
- [x] All write routes use authenticated user id as source of truth
- [x] Web app sends Clerk tokens in headers
- [x] Mobile app sends Clerk tokens in headers
- [x] All API calls remove user_id from request body
- [x] Server write queries consistently derive user id from req.auth.userId
- [x] 403 Forbidden returned on all cross-user write attempts
- [x] Rate limiting added (via `backend/mid/rate.js` and wired in `backend/index.js`)
- [x] Audit logging for failed access attempts (via `backend/mid/audit.js`)

Audit event examples now emitted as structured logs:
- `forbidden_resource_access`
- `forbidden_write_access`
- `auth_missing_token`
- `auth_token_verification_failed`
- `rate_limit_exceeded`

---

## 🔐 Account Data Completely Isolated

```
Database User Data (PostgreSQL)
  ├─ User 1 (Clerk: user_abc123)
  │  ├─ 50 transactions
  │  ├─ 5 budgets
  │  ├─ 3 debts
  │  └─ 1 savings goal
  │
  ├─ User 2 (Clerk: user_def456)
  │  ├─ 25 transactions
  │  ├─ 2 budgets
  │  ├─ 1 debt
  │  └─ 0 savings goals
  │
  └─ User 3 (Clerk: user_ghi789)
     ├─ 100+ transactions
     ├─ 10 budgets
     ├─ 7 debts
     └─ 4 savings goals

API Access Control
  ├─ User 1 with token can see: ONLY User 1's data
  ├─ User 2 with token can see: ONLY User 2's data
  └─ User 3 with token can see: ONLY User 3's data
```

🎯 **Target Result After Plan Completion: Each account is 100% isolated from all others**
