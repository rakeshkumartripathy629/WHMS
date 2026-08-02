import { Router } from 'express';
import { barcodeController } from '@modules/barcode/barcode.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { validate } from '@core/middlewares/validate';
import {
  generateBarcodeSchema,
  generateQrSchema,
  productBarcodeParamsSchema
} from '@modules/barcode/barcode.validation';

export const barcodeRouter: Router = Router();
barcodeRouter.use(authenticate);

/**
 * @swagger
 * /barcode/generate:
 *   post:
 *     summary: Generate a barcode image (code128, ean13, upca, code39, gs1_128)
 *     tags: [Barcode]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [data]
 *             properties:
 *               data: { type: string }
 *               format: { type: string, enum: [code128, ean13, upca, code39, gs1_128] }
 *               width: { type: number }
 *               height: { type: number }
 *               includeText: { type: boolean }
 *     responses:
 *       200:
 *         description: PNG barcode image
 */
barcodeRouter.post('/generate', validate({ body: generateBarcodeSchema }), barcodeController.generateBarcode);

/**
 * @swagger
 * /barcode/qr:
 *   post:
 *     summary: Generate a QR code image
 *     tags: [Barcode]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [data]
 *             properties:
 *               data: { type: string }
 *               width: { type: number }
 *               margin: { type: number }
 *     responses:
 *       200:
 *         description: PNG QR image
 */
barcodeRouter.post('/qr', validate({ body: generateQrSchema }), barcodeController.generateQr);

/**
 * @swagger
 * /barcode/product/{productId}:
 *   get:
 *     summary: Generate a barcode for a product (uses its barcode or SKU)
 *     tags: [Barcode]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: PNG barcode image
 */
barcodeRouter.get(
  '/product/:productId',
  validate({ params: productBarcodeParamsSchema }),
  barcodeController.productBarcode
);

/**
 * @swagger
 * /barcode/product/{productId}/qr:
 *   get:
 *     summary: Generate a QR code for a product
 *     tags: [Barcode]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: PNG QR image
 */
barcodeRouter.get(
  '/product/:productId/qr',
  validate({ params: productBarcodeParamsSchema }),
  barcodeController.productQr
);

/**
 * @swagger
 * /barcode/validate:
 *   post:
 *     summary: Validate a barcode value
 *     tags: [Barcode]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [data]
 *             properties:
 *               data: { type: string }
 *     responses:
 *       200:
 *         description: Validation result
 */
barcodeRouter.post('/validate', barcodeController.validate);

export default barcodeRouter;
