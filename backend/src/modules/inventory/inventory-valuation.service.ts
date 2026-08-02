import { Types } from 'mongoose';
import { InventoryModel } from '@modules/inventory/inventory.model';
import { StockMovementModel, type IStockMovement } from '@modules/inventory/stock-movement.model';
import { ProductModel } from '@modules/products/product.model';
import { InventoryMovementType, ValuationMethod } from '@shared/enums';

const IN_MOVEMENTS = new Set<InventoryMovementType>([
  InventoryMovementType.PURCHASE_RECEIVED,
  InventoryMovementType.TRANSFER_IN,
  InventoryMovementType.ADJUSTMENT_INCREASE,
  InventoryMovementType.RETURN_IN,
  InventoryMovementType.SALE_CANCELLED_RESTOCK
]);

const OUT_MOVEMENTS = new Set<InventoryMovementType>([
  InventoryMovementType.SALES_ISSUED,
  InventoryMovementType.TRANSFER_OUT,
  InventoryMovementType.ADJUSTMENT_DECREASE,
  InventoryMovementType.DAMAGE,
  InventoryMovementType.EXPIRY
]);

interface CostLayer {
  quantity: number;
  unitCost: number;
}

export interface ValuationItem {
  productId: string;
  product: { _id: string; name: string; sku: string; barcode?: string | null } | null;
  quantityOnHand: number;
  inventoryValue: number;
  cogs: number;
  averageCost: number;
  batches: Array<{ batchNumber: string | null; quantity: number; unitCost: number }>;
}

export interface ValuationResult {
  method: ValuationMethod;
  totalInventoryValue: number;
  totalCogs: number;
  itemCount: number;
  items: ValuationItem[];
}

export interface ValuationFilters {
  productId?: string;
  warehouseId?: string;
}

function makeLayer(movement: IStockMovement): CostLayer {
  const unitCost = Number(movement.unitCost) || 0;
  return { quantity: movement.quantity, unitCost };
}

export function applyMethod(
  method: ValuationMethod,
  movements: IStockMovement[]
): { cogs: number; inventoryValue: number; layers: CostLayer[] } {
  const layers: CostLayer[] = [];
  let cogs = 0;

  if (method === ValuationMethod.AVERAGE) {
    let totalQty = 0;
    let totalCost = 0;
    for (const movement of movements) {
      if (IN_MOVEMENTS.has(movement.type)) {
        const layer = makeLayer(movement);
        totalQty += layer.quantity;
        totalCost += layer.quantity * layer.unitCost;
      } else if (OUT_MOVEMENTS.has(movement.type)) {
        const avg = totalQty > 0 ? totalCost / totalQty : 0;
        const consumed = Math.min(movement.quantity, totalQty);
        cogs += consumed * avg;
        totalQty -= consumed;
        totalCost = totalQty > 0 ? totalQty * avg : 0;
      }
    }
    const avg = totalQty > 0 ? totalCost / totalQty : 0;
    return { cogs, inventoryValue: totalQty * avg, layers: [{ quantity: totalQty, unitCost: avg }] };
  }

  for (const movement of movements) {
    if (IN_MOVEMENTS.has(movement.type)) {
      layers.push(makeLayer(movement));
    } else if (OUT_MOVEMENTS.has(movement.type)) {
      let remaining = movement.quantity;
      while (remaining > 0 && layers.length > 0) {
        const index = method === ValuationMethod.LIFO ? layers.length - 1 : 0;
        const current = layers[index];
        const consumed = Math.min(current.quantity, remaining);
        cogs += consumed * current.unitCost;
        current.quantity -= consumed;
        remaining -= consumed;
        if (current.quantity <= 0) layers.splice(index, 1);
      }
    }
  }

  const inventoryValue = layers.reduce((sum, layer) => sum + layer.quantity * layer.unitCost, 0);
  return { cogs, inventoryValue, layers };
}

export const inventoryValuationService = {
  async valuate(
    method: ValuationMethod = ValuationMethod.AVERAGE,
    filters: ValuationFilters = {}
  ): Promise<ValuationResult> {
    const inventoryFilter: Record<string, unknown> = { deletedAt: null, quantity: { $gt: 0 } };
    if (filters.productId && Types.ObjectId.isValid(filters.productId)) {
      inventoryFilter.productId = new Types.ObjectId(filters.productId);
    }
    if (filters.warehouseId && Types.ObjectId.isValid(filters.warehouseId)) {
      inventoryFilter.warehouseId = new Types.ObjectId(filters.warehouseId);
    }

    const inventoryDocs = await InventoryModel.find(inventoryFilter)
      .select('productId warehouseId quantity unitCost batchNumber lotNumber expiryDate')
      .lean();

    const productIds = [...new Set(inventoryDocs.map((doc) => doc.productId.toString()))];
    const products = await ProductModel.find({ _id: { $in: productIds } })
      .select('name sku barcode')
      .lean();

    const productMap = new Map<string, { _id: string; name: string; sku: string; barcode?: string | null }>(
      products.map((product) => [product._id.toString(), {
        _id: product._id.toString(),
        name: product.name,
        sku: product.sku,
        barcode: product.barcode ?? null
      }])
    );

    const items: ValuationItem[] = [];

    for (const inventory of inventoryDocs) {
      const productId = inventory.productId;
      const movementFilter: Record<string, unknown> = { productId };
      if (filters.warehouseId) movementFilter.warehouseId = inventory.warehouseId;

      const movements = await StockMovementModel.find(movementFilter)
        .sort({ createdAt: 1 })
        .lean() as unknown as IStockMovement[];

      const { cogs, inventoryValue, layers } = applyMethod(method, movements);

      const averageCost =
        inventory.quantity > 0 && inventory.unitCost
          ? inventory.unitCost
          : (inventoryValue / Math.max(1, inventory.quantity));

      items.push({
        productId: inventory.productId.toString(),
        product: productMap.get(productId.toString()) ?? null,
        quantityOnHand: inventory.quantity,
        inventoryValue,
        cogs,
        averageCost: Number(averageCost.toFixed(4)),
        batches: layers.map((layer) => ({
          batchNumber: inventory.batchNumber ?? inventory.lotNumber ?? null,
          quantity: layer.quantity,
          unitCost: layer.unitCost
        }))
      });
    }

    return {
      method,
      totalInventoryValue: Number(items.reduce((sum, item) => sum + item.inventoryValue, 0).toFixed(2)),
      totalCogs: Number(items.reduce((sum, item) => sum + item.cogs, 0).toFixed(2)),
      itemCount: items.length,
      items
    };
  }
};
