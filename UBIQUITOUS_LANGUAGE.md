# Ubiquitous Language — Save Bite

Every domain term below maps directly to a first-class type or port in `src/domain/`. Generic wrapper names (`Manager`, `Handler`, `Helper`, `Util`) are avoided.

| Term | Definition | Aliases to avoid | Named in code at |
| :--- | :--- | :--- | :--- |
| **UserAccount** | An authenticated identity scoped to one `AccountRole` (`Customer` linked to a `CustomerProfile`, `Business` linked to a `Vendor`, or `Admin`). | User, Member, AuthObj | `src/domain/types.ts:25` |
| **Vendor** | A participating food business (`Bakery`, `Restaurant`, `Cafe`, `Supermarket`, or `CloudKitchen`) that lists surplus food and verifies counter pickups. | Store, Merchant, Donor, Seller | `src/domain/types.ts:45` |
| **SurplusLot** | A priced, time-bounded batch of excess food listed by a Vendor with integer-cent pricing, unit weight, pickup window, and lifecycle state. | Item, Donation, Post, Product, Deal | `src/domain/types.ts:67` |
| **PickupWindow** | The valid collection interval (`startsAtIso` to `endsAtIso`) bounded by `expiresAtIso` during which a Customer may collect a SurplusLot. | Slot, TimeRange, Schedule | `src/domain/types.ts:55` |
| **ListingState** | Tagged lifecycle state of a SurplusLot: `Available` (with remaining units), `SoldOut`, `Donated` (with NGO name), or `Expired`. | StatusFlag, IsActive, Availability | `src/domain/types.ts:61` |
| **Reservation** | A Customer's claim on one or more units of a SurplusLot, holding paid cents, savings, QR payload, and lifecycle state. | Order, Booking, Request, Claim | `src/domain/types.ts:91` |
| **ReservationState** | Tagged lifecycle state of a Reservation: `PendingPickup`, `Collected`, `Cancelled`, or `Expired`. | OrderStatus, PickupFlag | `src/domain/types.ts:85` |
| **CustomerProfile** | A consumer record storing preferred food categories, loyalty points balance, meals rescued, CO₂ avoided, and ledger entries. | Buyer, Consumer, Wallet | `src/domain/types.ts:115` |
| **LoyaltyEntry** | An immutable ledger entry recording why a Customer earned or spent rescue points. | RewardLog, PointsRow | `src/domain/types.ts:108` |
| **ForecastAdvice** | Surplus prediction, recommended dynamic discount, best selling window, production batch suggestion, and Sell-vs-Donate action for a SurplusLot. | PredictionResult, AIHint | `src/domain/types.ts:143` |
| **SellVsDonateAction** | Recommended disposition for remaining stock: `SellAtDiscount`, `FlashMarkdown`, or `DonateToPartner`. | Disposition, RecommendationType | `src/domain/types.ts:138` |
| **ExpiryAlert** | Warning or Urgent notification raised when an `Available` SurplusLot is within 3 hours of expiry. | ExpiryWarning, Notification | `src/domain/types.ts:155` |
| **FeedbackNote** | A rating and comment submitted by a signed-in Customer or Business user for platform review. | Review, SurveyItem | `src/domain/types.ts:35` |
| **MarketplaceStore** | Persistence port owned by the domain for reading and saving `UserAccount`, `Vendor`, `SurplusLot`, `Reservation`, `CustomerProfile`, `HistoricalSalesRecord`, and `FeedbackNote` records. | DatabaseManager, DBHelper, DAO | `src/domain/ports.ts:20` |

## Flagged Ambiguities

1. **"User" vs. `UserAccount` vs. `CustomerProfile`:** Calling everyone a "user" blurs login identity with consumer loyalty state. **Winner:** `UserAccount` holds credentials and role (`src/domain/types.ts:25`), while `CustomerProfile` holds consumer preferences and `LoyaltyEntry` history (`src/domain/types.ts:115`).
2. **"Booking / Order / Request" vs. `Reservation`:** Customers reserve surplus inventory for in-store pickup rather than placing shipping orders. **Winner: `Reservation`** (`src/domain/types.ts:91`).
3. **"Expiry time" vs. "Pickup end time":** Two timestamps bound a lot's end of life. **Winner:** `PickupWindow` separates `endsAtIso` (counter collection closes) from `expiresAtIso` (food safety expiry) and enforces `startsAt < endsAt <= expiresAt` at `src/domain/marketplaceRules.ts:15-33`.
4. **"Price" in dollars vs. integer cents:** UI forms accept decimal dollars, whereas domain logic uses integer cents (`originalPriceCents`, `discountedPriceCents`). **Winner:** Domain functions accept integer cents only (`src/domain/types.ts:77-78`).
