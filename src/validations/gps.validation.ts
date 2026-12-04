import { z } from 'zod';

// Validasi latitude: rentang -90 hingga 90
export const latitudeSchema = z.number()
  .min(-90, 'Latitude harus antara -90 dan 90')
  .max(90, 'Latitude harus antara -90 dan 90');

// Validasi longitude: rentang -180 hingga 180
export const longitudeSchema = z.number()
  .min(-180, 'Longitude harus antara -180 dan 180')
  .max(180, 'Longitude harus antara -180 dan 180');

// Schema untuk koordinat GPS (dari Geolocation API)
export const gpsCoordinatesSchema = z.object({
  latitude: z.number()
    .min(-90, 'Latitude harus antara -90 dan 90')
    .max(90, 'Latitude harus antara -90 dan 90'),
  longitude: z.number()
    .min(-180, 'Longitude harus antara -180 dan 180')
    .max(180, 'Longitude harus antara -180 dan 180'),
  accuracy: z.number().positive('Akurasi harus bernilai positif').optional(),
});

// Schema untuk membuat/ganti lokasi GPS
export const createGpsLocationSchema = z.object({
  nama: z.string()
    .min(1, 'Nama lokasi tidak boleh kosong')
    .max(100, 'Nama lokasi terlalu panjang'),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  radius: z.number()
    .int('Radius harus berupa bilangan bulat')
    .min(10, 'Radius minimal 10 meter')
    .max(10000, 'Radius maksimal 10000 meter')
    .default(100),
  isActive: z.boolean().default(true),
});

// Schema untuk update lokasi GPS
export const updateGpsLocationSchema = z.object({
  nama: z.string()
    .min(1, 'Nama lokasi tidak boleh kosong')
    .max(100, 'Nama lokasi terlalu panjang')
    .optional(),
  latitude: latitudeSchema.optional(),
  longitude: longitudeSchema.optional(),
  radius: z.number()
    .int('Radius harus berupa bilangan bulat')
    .min(10, 'Radius minimal 10 meter')
    .max(10000, 'Radius maksimal 10000 meter')
    .optional(),
  isActive: z.boolean().optional(),
});

// Schema untuk validasi posisi karyawan
export const validatePositionSchema = z.object({
  latitude: z.number()
    .min(-90, 'Latitude harus antara -90 dan 90')
    .max(90, 'Latitude harus antara -90 dan 90'),
  longitude: z.number()
    .min(-180, 'Longitude harus antara -180 dan 180')
    .max(180, 'Longitude harus antara -180 dan 180'),
  locationId: z.string().optional(),
});

// Export types
export type GpsCoordinatesInput = z.infer<typeof gpsCoordinatesSchema>;
export type CreateGpsLocationInput = z.infer<typeof createGpsLocationSchema>;
export type UpdateGpsLocationInput = z.infer<typeof updateGpsLocationSchema>;
export type ValidatePositionInput = z.infer<typeof validatePositionSchema>;
