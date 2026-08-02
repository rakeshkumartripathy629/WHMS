import bwipjs from 'bwip-js';
import QRCode from 'qrcode';
import { BadRequestException } from '@core/exceptions/BadRequestException';

export type BarcodeFormat = 'code128' | 'ean13' | 'upca' | 'code39' | 'gs1_128';

export interface BarcodeOptions {
  text?: string;
  width?: number;
  height?: number;
  includeText?: boolean;
}

const VALID_FORMATS: BarcodeFormat[] = ['code128', 'ean13', 'upca', 'code39', 'gs1_128'];

export const barcodeService = {
  async generateBarcode(data: string, format: BarcodeFormat = 'code128', options: BarcodeOptions = {}): Promise<Buffer> {
    if (!data || data.length === 0) {
      throw new BadRequestException('Barcode data is required');
    }
    if (!VALID_FORMATS.includes(format)) {
      throw new BadRequestException(`Unsupported barcode format: ${format}`);
    }

    try {
      return (await bwipjs.toBuffer({
        bcid: format,
        text: options.text ?? data,
        scale: 3,
        height: options.height ?? 10,
        width: options.width ?? 2,
        includetext: options.includeText ?? true,
        textxalign: 'center',
        paddingwidth: 5,
        paddingheight: 5,
        backgroundcolor: 'FFFFFF'
      })) as Buffer;
    } catch (error) {
      throw new BadRequestException(`Failed to generate barcode: ${(error as Error).message}`);
    }
  },

  async generateQrCode(data: string, options: { width?: number; margin?: number } = {}): Promise<Buffer> {
    if (!data) {
      throw new BadRequestException('QR code data is required');
    }
    return QRCode.toBuffer(data, {
      type: 'png',
      width: options.width ?? 256,
      margin: options.margin ?? 2,
      errorCorrectionLevel: 'M'
    });
  },

  validateBarcodeValue(value: string): boolean {
    return /^[A-Za-z0-9\-_.: ]{4,64}$/.test(value);
  }
};
