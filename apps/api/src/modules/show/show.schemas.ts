import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

export const idSchema = z.guid().transform((id) => id.toLowerCase());
const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export const listShowroomsQuery = z.object({
  categoryId: idSchema.optional(),
  stageId: idSchema.optional(),
  page: pageQuery.catch(1),
});

export type ListShowroomsQuery = z.infer<typeof listShowroomsQuery>;

export const publicShowroomParams = z.object({ slug: z.string().min(1).max(60) });

export const collectionInput = z.object({
  featuredProductIds: z.array(idSchema),
  collectionOrder: z.array(idSchema),
});

const artisanInput = z.object({
  name: z.string().trim().min(2).max(80),
  bio: z.string().max(500).optional(),
  portraitImageId: idSchema.optional(),
});

export const updateShowroomInput = z.object({
  name: z.string().trim().min(3).max(80).optional(),
  coverImageId: idSchema.nullable().optional(),
  story: z.string().trim().min(50).max(5000).nullable().optional(),
  familyHistory: z.string().max(5000).nullable().optional(),
  artisans: z.array(artisanInput).optional(),
  address: z.string().trim().min(10).max(200).nullable().optional(),
  contactPhone: z
    .string()
    .regex(/^0[0-9]{9}$/)
    .optional(),
  contactEmail: z.email().max(254).nullable().optional(),
  otherLinks: z.string().max(200).nullable().optional(),
  version: z.number().int(),
});

export const certificateInput = z.object({
  name: z.string().trim().min(3).max(120),
  issuer: z.string().max(120).optional(),
  issuedYear: z.number().int().min(1900).optional(),
  imageId: idSchema.optional(),
});

export const galleryInput = z.object({
  images: z.array(z.object({ mediaId: idSchema, alt: z.string().max(150).optional() })),
});

export const specialtiesInput = z.object({
  categoryIds: z.array(idSchema),
  stageIds: z.array(idSchema),
});

export const locationInput = z.object({
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
});

const openingHour = z.object({
  weekday: z.number().int().min(1).max(7),
  isClosed: z.boolean(),
  openTime: z.string().regex(timePattern).optional(),
  closeTime: z.string().regex(timePattern).optional(),
});

export const openingHoursInput = z.object({
  hours: z.array(openingHour),
  acceptsVisitors: z.boolean(),
});
