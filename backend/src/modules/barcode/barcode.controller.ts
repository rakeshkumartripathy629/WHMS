import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { barcodeService } from '@shared/services/barcode.service';
import { productRepository } from '@modules/products/product.repository';
import { NotFoundException } from '@core/exceptions';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type {
  GenerateBarcodeInput,
  GenerateQrInput
} from '@modules/barcode/barcode.validation';

function sendImage(res: Response, buffer: Buffer, contentType: string, filename: string): void {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.send(buffer);
}

export const barcodeController = {
  generateBarcode: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { data, format, width, height, includeText } = req.body as GenerateBarcodeInput;
    const buffer = await barcodeService.generateBarcode(data, format, {
      width,
      height,
      includeText
    });
    sendImage(res, buffer, 'image/png', `${data.replace(/[^a-zA-Z0-9]/g, '_')}.png`);
  }),

  generateQr: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { data, width, margin } = req.body as GenerateQrInput;
    const buffer = await barcodeService.generateQrCode(data, { width, margin });
    sendImage(res, buffer, 'image/png', 'qrcode.png');
  }),

  productBarcode: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const product = await productRepository.findByIdActive(req.params.productId);
    if (!product) {
      throw new NotFoundException('Product');
    }
    const value = product.barcode ?? product.sku;
    const buffer = await barcodeService.generateBarcode(value, 'code128', {
      text: `${product.sku} | ${product.name}`.slice(0, 60)
    });
    sendImage(res, buffer, 'image/png', `${product.sku}.png`);
  }),

  productQr: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const product = await productRepository.findByIdActive(req.params.productId);
    if (!product) {
      throw new NotFoundException('Product');
    }
    const buffer = await barcodeService.generateQrCode(
      JSON.stringify({ sku: product.sku, name: product.name, id: product._id.toString() })
    );
    sendImage(res, buffer, 'image/png', `${product.sku}.png`);
  }),

  validate: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { data } = req.body as { data: string };
    const valid = barcodeService.validateBarcodeValue(data);
    res.status(200).json(ApiResponse.success({ data, valid }, 'Barcode validation result'));
  })
};

export default barcodeController;
