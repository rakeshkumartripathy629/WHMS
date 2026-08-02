import { Types } from 'mongoose';
import { InventoryModel } from '@modules/inventory/inventory.model';
import type { BatchQuery } from '@modules/inventory/inventory.validation';

export type BatchStatus = 'valid' | 'expiring' | 'expired';

const EXPIRING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export interface BatchItem {
  inventoryId: string;
  productId: string;
  product: { _id: string; name: string; sku: string; barcode?: string | null } | null;
  warehouseId: string;
  warehouse: { _id: string; name: string; code?: string | null } | null;
  batchNumber: string | null;
  lotNumber: string | null;
  expiryDate: Date | null;
  quantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  unitCost: number;
  status: BatchStatus;
}

function resolveStatus(expiryDate: Date | null, now: Date): BatchStatus {
  if (!expiryDate) return 'valid';
  if (expiryDate.getTime() < now.getTime()) return 'expired';
  if (expiryDate.getTime() <= now.getTime() + EXPIRING_WINDOW_MS) return 'expiring';
  return 'valid';
}

export const inventoryBatchService = {
  async list(query: BatchQuery = {}): Promise<{ items: BatchItem[]; total: number }> {
    const filter: Record<string, unknown> = {
      deletedAt: null,
      $or: [{ batchNumber: { $ne: null } }, { lotNumber: { $ne: null } }]
    };
    if (query.productId && Types.ObjectId.isValid(query.productId)) {
      filter.productId = new Types.ObjectId(query.productId);
    }
    if (query.warehouseId && Types.ObjectId.isValid(query.warehouseId)) {
      filter.warehouseId = new Types.ObjectId(query.warehouseId);
    }

    const docs = await InventoryModel.find(filter)
      .sort({ expiryDate: 1, createdAt: 1 })
      .populate({ path: 'productId', select: 'name sku barcode' })
      .populate({ path: 'warehouseId', select: 'name code' })
      .lean();

    const now = new Date();
    const items: BatchItem[] = docs.map((doc: Record<string, any>) => {
      const status = resolveStatus(doc.expiryDate ? new Date(doc.expiryDate) : null, now);
      return {
        inventoryId: doc._id.toString(),
        productId: doc.productId?._id?.toString() ?? doc.productId?.toString() ?? '',
        product: doc.productId
          ? {
              _id: doc.productId._id?.toString() ?? doc.productId.toString(),
              name: doc.productId.name,
              sku: doc.productId.sku,
              barcode: doc.productId.barcode ?? null
            }
          : null,
        warehouseId: doc.warehouseId?._id?.toString() ?? doc.warehouseId?.toString() ?? '',
        warehouse: doc.warehouseId
          ? {
              _id: doc.warehouseId._id?.toString() ?? doc.warehouseId.toString(),
              name: doc.warehouseId.name,
              code: doc.warehouseId.code ?? null
            }
          : null,
        batchNumber: doc.batchNumber ?? null,
        lotNumber: doc.lotNumber ?? null,
        expiryDate: doc.expiryDate ?? null,
        quantity: doc.quantity ?? 0,
        reservedQuantity: doc.reservedQuantity ?? 0,
        damagedQuantity: doc.damagedQuantity ?? 0,
        unitCost: doc.unitCost ?? 0,
        status
      };
    });

    const filtered = query.status ? items.filter((item) => item.status === query.status) : items;

    return {
      items: filtered,
      total: filtered.length
    };
  }
};
