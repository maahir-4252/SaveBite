import type { MarketplaceStore } from '../../domain/ports';
import type {
  CustomerProfile,
  FeedbackNote,
  HistoricalSalesRecord,
  Reservation,
  SurplusLot,
  UserAccount,
  Vendor,
} from '../../domain/types';

export class InMemoryMarketplaceStore implements MarketplaceStore {
  private accounts = new Map<string, UserAccount>();
  private vendors = new Map<string, Vendor>();
  private lots = new Map<string, SurplusLot>();
  private reservations = new Map<string, Reservation>();
  private customers = new Map<string, CustomerProfile>();
  private history: HistoricalSalesRecord[] = [];
  private feedback: FeedbackNote[] = [];

  listAccounts(): UserAccount[] {
    return [...this.accounts.values()];
  }

  getAccountById(accountId: string): UserAccount | undefined {
    return this.accounts.get(accountId);
  }

  getAccountByEmail(email: string): UserAccount | undefined {
    const normalized = email.trim().toLowerCase();
    for (const acc of this.accounts.values()) {
      if (acc.email.toLowerCase() === normalized) {
        return acc;
      }
    }
    return undefined;
  }

  saveAccount(account: UserAccount): void {
    this.accounts.set(account.id, account);
  }

  listVendors(): Vendor[] {
    return [...this.vendors.values()];
  }

  getVendor(vendorId: string): Vendor | undefined {
    return this.vendors.get(vendorId);
  }

  saveVendor(vendor: Vendor): void {
    this.vendors.set(vendor.id, vendor);
  }

  listLots(): SurplusLot[] {
    return [...this.lots.values()];
  }

  getLot(lotId: string): SurplusLot | undefined {
    return this.lots.get(lotId);
  }

  saveLot(lot: SurplusLot): void {
    this.lots.set(lot.id, lot);
  }

  listReservations(): Reservation[] {
    return [...this.reservations.values()];
  }

  getReservation(reservationId: string): Reservation | undefined {
    return this.reservations.get(reservationId);
  }

  getReservationByPickupCode(pickupCode: string): Reservation | undefined {
    for (const res of this.reservations.values()) {
      if (
        (res.state.kind === 'PendingPickup' || res.state.kind === 'Collected') &&
        res.state.pickupCode.toUpperCase() === pickupCode.toUpperCase()
      ) {
        return res;
      }
    }
    return undefined;
  }

  saveReservation(reservation: Reservation): void {
    this.reservations.set(reservation.id, reservation);
  }

  getCustomer(customerId: string): CustomerProfile | undefined {
    return this.customers.get(customerId);
  }

  saveCustomer(customer: CustomerProfile): void {
    this.customers.set(customer.id, customer);
  }

  listSalesHistory(vendorId?: string): HistoricalSalesRecord[] {
    if (!vendorId) {
      return [...this.history];
    }
    return this.history.filter(h => h.vendorId === vendorId);
  }

  saveSalesRecord(record: HistoricalSalesRecord): void {
    this.history.push(record);
  }

  listFeedback(): FeedbackNote[] {
    return [...this.feedback];
  }

  saveFeedback(note: FeedbackNote): void {
    this.feedback.unshift(note);
  }
}
