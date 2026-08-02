import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

const barcodeFormatSchema = z.enum(['code128', 'ean13', 'upca', 'code39', 'gs1_128']);

export const generateBarcodeSchema = z.object({
  data: z.string().trim().min(1, 'Barcode data is required').max(64),
  format: barcodeFormatSchema.optional(),
  width: z.number().int().min(1).max(100).optional(),
  height: z.number().int().min(1).max(500).optional(),
  includeText: z.boolean().optional()
});

export const generateQrSchema = z.object({
  data: z.string().trim().min(1, 'QR data is required').max(1024),
  width: z.number().int().min(64).max(1024).optional(),
  margin: z.number().int().min(0).max(20).optional()
});

export const productBarcodeParamsSchema = z.object({
  productId: objectIdSchema
});

export type GenerateBarcodeInput = z.infer<typeof generateBarcodeSchema>;
export type GenerateQrInput = z.infer<typeof generateQrSchema>;
export type ProductBarcodeParams = z.infer<typeof productBarcodeParamsSchema>;
