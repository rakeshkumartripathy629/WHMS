import { inventoryRepository } from '@modules/inventory/inventory.repository';
import { SalesOrderRepository } from '@modules/sales-orders/sales-order.repository';
import { returnRepository } from '@modules/returns/return.repository';
import { reservationRepository } from '@modules/reservations/reservation.repository';
import { adjustmentRepository } from '@modules/adjustments/adjustment.repository';
import { transferRepository } from '@modules/transfers/transfer.repository';

const salesOrderRepository = new SalesOrderRepository();

export const dashboardService = {
  async getOverview(warehouseId: string | null) {
    const filter: Record<string, unknown> = { deletedAt: null };
    const warehouseFilter = warehouseId ? { warehouseId } : {};

    const [inventoryCount, lowStockCount, pendingTransfers, pendingAdjustments, openReservations] = await Promise.all([
      inventoryRepository.countByFilter({ ...filter, ...warehouseFilter }),
      inventoryRepository.countByFilter({ ...filter, ...warehouseFilter, quantity: { $lte: 10 } }),
      transferRepository.countByFilter({ ...filter, ...warehouseFilter, status: 'PENDING' }),
      adjustmentRepository.countByFilter({ ...filter, ...warehouseFilter, status: 'PENDING' }),
      reservationRepository.countByFilter({ ...filter, ...warehouseFilter, status: 'ACTIVE' })
    ]);

    const recentOrders = await salesOrderRepository.find({ ...filter, ...warehouseFilter }, { sort: { createdAt: -1 }, limit: 5, skip: 0 });
    const recentReturns = await returnRepository.find({ ...filter, ...warehouseFilter }, { sort: { createdAt: -1 }, limit: 5, skip: 0 });

    return {
      inventoryCount,
      lowStockCount,
      pendingTransfers,
      pendingAdjustments,
      openReservations,
      recentOrders,
      recentReturns
    };
  }
};
