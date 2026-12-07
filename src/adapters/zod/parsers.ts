import { z } from 'zod';
import type { FoodCategory, VendorCategory } from '../../domain/types';

const foodCategorySchema: z.ZodType<FoodCategory> = z.enum([
  'Pastries',
  'Meals',
  'Produce',
  'Groceries',
  'Beverages',
]);

const vendorCategorySchema: z.ZodType<VendorCategory> = z.enum([
  'Bakery',
  'Restaurant',
  'Cafe',
  'Supermarket',
  'CloudKitchen',
]);

export const registerInputSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('Customer'),
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().email().max(120),
    password: z.string().min(6).max(100),
    preferredCategories: z.array(foodCategorySchema).default(['Pastries', 'Meals']),
  }),
  z.object({
    role: z.literal('Business'),
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().email().max(120),
    password: z.string().min(6).max(100),
    vendorName: z.string().trim().min(2).max(80),
    vendorCategory: vendorCategorySchema,
    neighborhood: z.string().trim().min(2).max(60),
  }),
]);

export const loginInputSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(100),
});

export const publishLotInputSchema = z.object({
  vendorId: z.string().optional(),
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(5).max(240),
  foodCategory: foodCategorySchema,
  weightKgPerUnit: z.coerce.number().positive().max(25),
  originalPriceCents: z.coerce.number().int().positive(),
  discountedPriceCents: z.coerce.number().int().positive(),
  initialUnits: z.coerce.number().int().positive().max(500),
  pickupStartOffsetMins: z.coerce.number().int().min(0).max(600).default(0),
  pickupDurationMins: z.coerce.number().int().min(30).max(720).default(150),
  expiryBufferMins: z.coerce.number().int().min(0).max(480).default(60),
});

export const reserveLotInputSchema = z.object({
  lotId: z.string().min(1),
  units: z.coerce.number().int().positive().max(20),
});

export const verifyPickupInputSchema = z.object({
  pickupCode: z.string().trim().min(4).max(24),
});

export const donateLotInputSchema = z.object({
  lotId: z.string().min(1),
  ngoName: z.string().trim().min(2).max(80).default('City Harvest Pantry'),
});

export const lotIdInputSchema = z.object({
  lotId: z.string().min(1),
});

export const reservationIdInputSchema = z.object({
  reservationId: z.string().min(1),
});

export const feedbackInputSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(4).max(300),
});
