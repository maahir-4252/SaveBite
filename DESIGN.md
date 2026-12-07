# Design Document — Save Bite

All terms follow [UBIQUITOUS_LANGUAGE.md](./UBIQUITOUS_LANGUAGE.md).

## Five Product Rules Enforced in Code

1. **Valid PickupWindow & Discount Bounds:** A `SurplusLot` must have `startsAt < endsAt <= expiresAt`, positive integer units, and `discountedPriceCents` between 10% and 85% below `originalPriceCents` (`src/domain/marketplaceRules.ts:15-100`).
2. **Atomic Stock Decrement & Role-Checked Actions:** A `Reservation` succeeds only when `lot.state.kind === 'Available'` and `units <= remainingUnits`, transitioning the `SurplusLot` to `SoldOut` when remaining reaches zero (`src/domain/marketplaceRules.ts:127-192`). Business lot mutations and pickup verification require ownership of `lot.vendorId` or `Admin` role (`src/domain/marketplaceRules.ts:114-125`).
3. **Dynamic Pricing & Sell-vs-Donate Guidance:** Using hours to expiry, remaining stock ratio, and historical hourly demand rate, `evaluateSellVsDonate` sets a dynamic discount (`20%`–`75%`) and recommends `DonateToPartner` when `<= 1.25h` remain (or `<= 2.0h` with >= 60% projected unsold surplus), while `buildExpiryAlert` emits `Warning` (`<= 3h`) or `Urgent` (`<= 1.5h`) alerts (`src/domain/pricingAndForecast.ts:88-184`).
4. **Single-Use QR Pickup Verification & Loyalty Award:** Verifying a `PendingPickup` `Reservation` transitions it to `Collected`, awards `10 pts` per `$1` saved plus `25` rescue bonus points per unit, and rejects replay scans (`src/domain/marketplaceRules.ts:194-244`).
5. **Cancellation Restores Stock & Reopens Lot:** Cancelling a `PendingPickup` `Reservation` before `pickupWindow.endsAtIso` transitions it to `Cancelled`, restores `units` to the `SurplusLot`, and reopens a `SoldOut` lot back to `Available` if still before `expiresAtIso` (`src/domain/marketplaceRules.ts:246-294`).

## Three Design Decisions

### 1. Make Illegal States Unrepresentable (`UserAccount`, `ListingState`, `ReservationState`)
- **Principle:** Types as Design (Lecture 24)
- **Location:** `src/domain/types.ts:25-28`, `src/domain/types.ts:61-65`, and `src/domain/types.ts:85-89`
- **Before & Why Changed:** Loose boolean flags and nullable foreign keys (like `isActive`, `vendorId?: string`, `customerId?: string`) allow illegal states such as a `Business` account without a `vendorId` or a `SoldOut` lot with `remainingUnits = 3`. Tagged unions bind `vendorId` strictly to `Business`, `customerId` strictly to `Customer`, `remainingUnits` strictly to `Available`, and `ngoName` strictly to `Donated`.

### 2. Dependency Inversion via `MarketplaceStore`, `Clock`, and `PasswordHasher` Ports
- **Principle:** Dependency Inversion Principle & Architectural Boundaries (Lectures 17–18, 23)
- **Location:** `src/domain/ports.ts:11-47`
- **Before & Why Changed:** Calling SQLite, `Date.now()`, or `crypto.scryptSync` directly inside domain logic ties tests to disk I/O, wall-clock time, and slow hashing. Defining `MarketplaceStore`, `Clock`, and `PasswordHasher` in `src/domain/ports.ts` lets `MarketplaceOperations` (`src/application/marketplaceService.ts`) run identically against `SqliteMarketplaceStore` + `ScryptPasswordHasher` in production and `InMemoryMarketplaceStore` + `FixedClock` + `PlainTestHasher` in Vitest.

### 3. Parse, Don't Validate at the HTTP Edge
- **Principle:** Parse at the Boundary (Lecture 24) & Single Responsibility (Lectures 17–18)
- **Location:** `src/adapters/zod/parsers.ts:22-94` and `src/adapters/http/respond.ts:5-31`
- **Before & Why Changed:** Hand-written `if (!body.x)` checks inside every route handler scatter input validation and hide malformed payloads. `parseJsonBody` parses untrusted JSON through discriminated Zod schemas at the API boundary before invoking `MarketplaceOperations`, while domain errors return typed `DomainResult<T>` values (`src/domain/types.ts:194-204`).

## Architectural Boundary

- **Inside the boundary (`src/domain/` and `src/application/`):** Pure TypeScript domain rules, pricing/forecasting logic, and port interfaces (`MarketplaceStore`, `Clock`, `PasswordHasher`). Zero imports from Next.js, React, `node:sqlite`, `node:crypto`, or Zod.
- **Outside the boundary (`src/adapters/` and `src/app/`):**
  - `src/adapters/sqlite/SqliteMarketplaceStore.ts` isolates `node:sqlite` persistence (with `/tmp` + in-memory fallback on Vercel).
  - `src/adapters/auth/scryptHasher.ts` and `src/adapters/auth/sessionToken.ts` isolate `node:crypto` password hashing and HMAC-SHA256 cookie signing.
  - `src/adapters/zod/parsers.ts` and `src/adapters/http/authGuard.ts` protect core operations from untrusted HTTP JSON and unauthenticated requests.
  - `src/adapters/memory/` provides `InMemoryMarketplaceStore`, `FixedClock`, and `PlainTestHasher` test doubles.

## AI Use

- **Tools used:** Antigravity coding agent for scaffolding the Next.js/TypeScript web app, implementing domain/adapter layers, writing Vitest suites, and drafting initial documentation.
- **One AI suggestion rejected & why:** The initial prototype exposed an unauthenticated client-side tab switcher (`Customer | Business | Admin`) with a hardcoded `cust_maya` user and no login boundary. We rejected keeping a client-side role toggle because any browser request could mutate any vendor's inventory; we replaced it with signed HTTP-only session cookies, salted `scrypt` authentication, and server-side role ownership checks (`assertCanManageVendor` at `src/domain/marketplaceRules.ts:114-125`).
