import { applyMethod } from '@modules/inventory/inventory-valuation.service';
import type { IStockMovement } from '@modules/inventory/stock-movement.model';
import { InventoryMovementType, ValuationMethod } from '@shared/enums';

function movement(
  type: InventoryMovementType,
  quantity: number,
  unitCost?: number,
  createdAt = new Date()
): IStockMovement {
  return {
    _id: '' as unknown as IStockMovement['_id'],
    productId: '' as unknown as IStockMovement['productId'],
    warehouseId: '' as unknown as IStockMovement['warehouseId'],
    type,
    quantity,
    unitCost: unitCost ?? null,
    batchNumber: null,
    referenceType: null,
    referenceId: null,
    balanceAfter: 0,
    reservedAfter: 0,
    note: null,
    createdBy: null,
    createdAt
  };
}

describe('inventory valuation', () => {
  const inbound = (quantity: number, cost: number) =>
    movement(InventoryMovementType.PURCHASE_RECEIVED, quantity, cost);
  const outbound = (quantity: number) => movement(InventoryMovementType.SALES_ISSUED, quantity);

  describe('FIFO', () => {
    it('consumes the oldest layers first', () => {
      const result = applyMethod(ValuationMethod.FIFO, [
        inbound(10, 100),
        inbound(10, 200),
        outbound(15)
      ]);

      expect(result.cogs).toBe(2000);
      expect(result.inventoryValue).toBe(1000);
      expect(result.layers).toEqual([{ quantity: 5, unitCost: 200 }]);
    });
  });

  describe('LIFO', () => {
    it('consumes the newest layers first', () => {
      const result = applyMethod(ValuationMethod.LIFO, [
        inbound(10, 100),
        inbound(10, 200),
        outbound(15)
      ]);

      expect(result.cogs).toBe(2500);
      expect(result.inventoryValue).toBe(500);
      expect(result.layers).toEqual([{ quantity: 5, unitCost: 100 }]);
    });
  });

  describe('AVERAGE', () => {
    it('uses a running weighted average cost', () => {
      const result = applyMethod(ValuationMethod.AVERAGE, [
        inbound(10, 100),
        inbound(10, 200),
        outbound(10)
      ]);

      expect(result.cogs).toBe(1500);
      expect(result.inventoryValue).toBe(1500);
      expect(result.layers).toEqual([{ quantity: 10, unitCost: 150 }]);
    });
  });

  it('does not run negative quantity on over-issuance', () => {
    const result = applyMethod(ValuationMethod.FIFO, [inbound(5, 10), outbound(20)]);

    expect(result.cogs).toBe(50);
    expect(result.inventoryValue).toBe(0);
  });
});
