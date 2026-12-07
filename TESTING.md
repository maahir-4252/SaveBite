# Testing Document — Save Bite

All 15 automated tests follow the **Arrange–Act–Assert (AAA)** pattern (Lectures 7–8) and swap external dependencies (`MarketplaceStore`, `Clock`, `PasswordHasher`) using `InMemoryMarketplaceStore`, `FixedClock`, and `PlainTestHasher` test doubles (Lectures 11–12).

## Rule-to-Test Matrix

| Product Rule | Test `file:line` | If untested — what stops us / gap |
| :--- | :--- | :--- |
| **Rule 1:** Valid `PickupWindow` & Discount Bounds (`10%`–`85%`) | `tests/marketplaceRules.test.ts:61-124` | Non-integer or negative `originalPriceCents` relies on `src/domain/marketplaceRules.ts:44-52` and Zod boundary checks (`src/adapters/zod/parsers.ts:52-54`). |
| **Rule 2:** Atomic Stock Decrement, `SoldOut` Transition & Ownership | `tests/marketplaceRules.test.ts:126-174` & `tests/pricingAndOperations.test.ts:85-108` | Concurrent HTTP writes across separate Node processes are not simulated in unit tests (single-process `DatabaseSync` serializes queries locally). |
| **Rule 3:** Dynamic Pricing, Sell-vs-Donate & `ExpiryAlert`s | `tests/pricingAndOperations.test.ts:12-45` | Covers `DonateToPartner` (`Urgent`) and `FlashMarkdown` (`Warning`); `SellAtDiscount` (>3h with sufficient demand) is exercised via UI/live seed data rather than a dedicated assertion. |
| **Rule 4:** Single-Use QR Pickup Verification, Loyalty Award & Donation Guard | `tests/marketplaceRules.test.ts:229-290` & `tests/pricingAndOperations.test.ts:110-130` | Covers first scan points math, replay rejection (`RESERVATION_NOT_PENDING`), and `SoldOut` donation rejection. |
| **Rule 5:** Cancellation Restores Stock & Reopens `SoldOut` Lot | `tests/marketplaceRules.test.ts:176-227` | Covers both valid reopening and `CANCELLATION_WINDOW_CLOSED` rejection; `Admin` override cancellation path has no separate test case. |
| **Auth, RBAC & Persistence Boundary:** Account Registration, `scrypt`, HMAC Cookie & SQLite Round-Trip | `tests/pricingAndOperations.test.ts:47-159` | Tests `MarketplaceOperations`, `ScryptPasswordHasher`, `sessionToken`, and `SqliteMarketplaceStore(':memory:')` directly; Next.js `src/app/api/*` route handlers are verified via live browser E2E testing rather than `next` HTTP mocks. |

## Summary

- **Rules tested:** **5 of 5** core product rules (plus auth/RBAC and SQLite persistence) are covered by automated unit tests in `tests/`.
- **One test I would call weak, and why:** `tests/pricingAndOperations.test.ts:110-130` (`completes Customer reserve -> Business QR verify -> Loyalty & Feedback persistence`) asserts `verifyPickupByCode` against the pre-seeded `SB-7492` reservation rather than creating a fresh `SurplusLot` + `Reservation` in the test itself. If `seedData.ts` changes `lot_sourdough`'s price or `SB-7492`'s units, the hardcoded `expect(custSnap.customer?.pointsBalance).toBe(300)` assertion will break even though the domain rule itself is correct.
