import { Types } from 'mongoose';
import { StockMovementModel, type IStockMovement } from '@modules/inventory/stock-movement.model';
import { InventoryMovementType } from '@shared/enums';
import { escapeRegex } from '@shared/utils/queryBuilder';

export interface RecordMovementInput {
  productId: string | Types.ObjectId;
  warehouseId: string | Types.ObjectId;
  type: InventoryMovementType;
  quantity: number;
  unitCost?: number | null;
  batchNumber?: string | null;
  referenceType?: string | null;
  referenceId?: string | Types.ObjectId | null;
  balanceAfter: number;
  reservedAfter?: number;
  note?: string | null;
  createdBy?: string | Types.ObjectId | null;
}

export const stockMovementService = {
  async record(input: RecordMovementInput): Promise<IStockMovement | null> {
    const doc = await StockMovementModel.create({
      productId: input.productId,
      warehouseId: input.warehouseId,
      type: input.type,
      quantity: input.quantity,
      unitCost: input.unitCost ?? null,
      batchNumber: input.batchNumber ?? null,
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
      balanceAfter: input.balanceAfter,
      reservedAfter: input.reservedAfter ?? 0,
      note: input.note ?? null,
      createdBy: input.createdBy ?? null
    }).catch(() => null);

    return doc as IStockMovement | null;
  },

  async list(
    options: {
      page: number;
      limit: number;
      warehouseId?: string;
      productId?: string;
      type?: string;
      from?: Date;
      to?: Date;
    }
  ) {
    const filter: Record<string, unknown> = {};
    if (options.warehouseId && Types.ObjectId.isValid(options.warehouseId)) {
      filter.warehouseId = new Types.ObjectId(options.warehouseId);
    }
    if (options.productId && Types.ObjectId.isValid(options.productId)) {
      filter.productId = new Types.ObjectId(options.productId);
    }
    if (options.type) filter.type = options.type;
    if (options.from || options.to) {
      const range: Record<string, Date> = {};
      if (options.from) range.$gte = options.from;
      if (options.to) range.$lte = options.to;
      filter.createdAt = range;
    }

    const [items, total] = await Promise.all([
      StockMovementModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((options.page - 1) * options.limit)
        .limit(options.limit)
        .populate({ path: 'productId', select: 'name sku barcode' })
        .lean(),
      StockMovementModel.countDocuments(filter)
    ]);

    return { items, total, page: options.page, limit: options.limit };
  },

  async history(productId: string, warehouseId: string, limit = 50): Promise<IStockMovement[]> {
    const filter: Record<string, unknown> = {};
    if (Types.ObjectId.isValid(productId)) filter.productId = productId;
    if (Types.ObjectId.isValid(warehouseId)) filter.warehouseId = warehouseId;

    return StockMovementModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean() as unknown as Promise<IStockMovement[]>;
  },

  searchFields(): string[] {
    return ['referenceType', 'type', 'batchNumber'];
  }
};

export { escapeRegex };
