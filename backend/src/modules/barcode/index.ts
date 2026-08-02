export { barcodeRouter } from '@modules/barcode/barcode.routes';
export { barcodeController } from '@modules/barcode/barcode.controller';
export { barcodeService } from '@shared/services/barcode.service';
export type {
  GenerateBarcodeInput,
  GenerateQrInput,
  ProductBarcodeParams
} from '@modules/barcode/barcode.validation';
