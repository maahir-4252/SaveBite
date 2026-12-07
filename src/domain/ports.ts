import type {
  CustomerProfile,
  FeedbackNote,
  HistoricalSalesRecord,
  Reservation,
  SurplusLot,
  UserAccount,
  Vendor,
} from './types';

export interface Clock {
  now(): Date;
}

export interface PasswordHasher {
  hash(plain: string): string;
  verify(plain: string, storedHash: string): boolean;
}

export interface MarketplaceStore {
  listAccounts(): UserAccount[];
  getAccountById(accountId: string): UserAccount | undefined;
  getAccountByEmail(email: string): UserAccount | undefined;
  saveAccount(account: UserAccount): void;

  listVendors(): Vendor[];
  getVendor(vendorId: string): Vendor | undefined;
  saveVendor(vendor: Vendor): void;

  listLots(): SurplusLot[];
  getLot(lotId: string): SurplusLot | undefined;
  saveLot(lot: SurplusLot): void;

  listReservations(): Reservation[];
  getReservation(reservationId: string): Reservation | undefined;
  getReservationByPickupCode(pickupCode: string): Reservation | undefined;
  saveReservation(reservation: Reservation): void;

  getCustomer(customerId: string): CustomerProfile | undefined;
  saveCustomer(customer: CustomerProfile): void;

  listSalesHistory(vendorId?: string): HistoricalSalesRecord[];
  saveSalesRecord(record: HistoricalSalesRecord): void;

  listFeedback(): FeedbackNote[];
  saveFeedback(note: FeedbackNote): void;
}
