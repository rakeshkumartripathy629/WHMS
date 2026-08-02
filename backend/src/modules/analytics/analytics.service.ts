import { Types } from 'mongoose';
import { InventoryModel } from '@modules/inventory/inventory.model';
import { SalesOrderModel } from '@modules/sales-orders/sales-order.model';
import { PurchaseOrderModel } from '@modules/purchase-orders/purchase-order.model';
import { StockMovementModel } from '@modules/inventory/stock-movement.model';
import { ReturnModel } from '@modules/returns/return.model';
import { SalesOrderStatus } from '@shared/enums';
import type { AnalyticsQuery } from '@modules/analytics/analytics.validation';

function buildDateMatch(from?: Date, to?: Date): Record<string, unknown> {
  if (!from && !to) return {};
  const range: Record<string, unknown> = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  return range;
}

function periodGroup(period: 'day' | 'week' | 'month'): Record<string, unknown> {
  switch (period) {
    case 'week':
      return {
        $dateTrunc: { date: '$placedAt', unit: 'isoWeek', timezone: 'UTC' }
      };
    case 'month':
      return {
        $dateTrunc: { date: '$placedAt', unit: 'month', timezone: 'UTC' }
      };
    default:
      return {
        $dateTrunc: { date: '$placedAt', unit: 'day', timezone: 'UTC' }
      };
  }
}

export const analyticsService = {
  async overview(query: AnalyticsQuery) {
    const warehouseFilter = query.warehouseId ? { warehouseId: new Types.ObjectId(query.warehouseId) } : {};
    const dateMatch = buildDateMatch(query.from, query.to);
    const orderMatch = { deletedAt: null, ...warehouseFilter, ...(Object.keys(dateMatch).length ? { placedAt: dateMatch } : {}) };

    const [revenueAgg, orderCountAgg, inventoryAgg, lowStockAgg, outstandingPOAgg, returnAgg, movementAgg] =
      await Promise.all([
        SalesOrderModel.aggregate([
          { $match: { ...orderMatch, status: { $in: [SalesOrderStatus.DELIVERED, SalesOrderStatus.PARTIALLY_DELIVERED, SalesOrderStatus.SHIPPED] } } },
          { $unwind: '$items' },
          { $group: { _id: null, revenue: { $sum: '$items.totalPrice' }, unitsSold: { $sum: '$items.quantity' } } }
        ]),
        SalesOrderModel.aggregate([
          { $match: orderMatch },
          { $group: { _id: null, total: { $sum: 1 } } },
          { $project: { _id: 0, total: 1 } }
        ]),
        InventoryModel.aggregate([
          { $match: { deletedAt: null, ...warehouseFilter } },
          {
            $lookup: {
              from: 'products',
              localField: 'productId',
              foreignField: '_id',
              as: 'product'
            }
          },
          { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
          {
            $group: {
              _id: null,
              skus: { $sum: 1 },
              totalUnits: { $sum: '$quantity' },
              reservedUnits: { $sum: '$reservedQuantity' },
              damagedUnits: { $sum: '$damagedQuantity' },
              inventoryValue: {
                $sum: {
                  $multiply: [
                    { $ifNull: ['$product.cost', 0] },
                    { $max: [{ $subtract: ['$quantity', '$reservedQuantity'] }, 0] }
                  ]
                }
              }
            }
          },
          { $project: { _id: 0 } }
        ]),
        InventoryModel.aggregate([
          {
            $match: {
              deletedAt: null,
              ...warehouseFilter,
              $expr: {
                $lte: ['$quantity', { $ifNull: ['$reorderPoint', '$minStock'] }]
              }
            }
          },
          { $group: { _id: null, count: { $sum: 1 } } },
          { $project: { _id: 0, count: 1 } }
        ]),
        PurchaseOrderModel.aggregate([
          { $match: { deletedAt: null, ...warehouseFilter, status: { $nin: ['CANCELLED', 'REJECTED', 'RECEIVED'] } } },
          { $group: { _id: null, count: { $sum: 1 } } },
          { $project: { _id: 0, count: 1 } }
        ]),
        ReturnModel.aggregate([
          { $match: { deletedAt: null, ...warehouseFilter, status: { $nin: ['COMPLETED', 'REJECTED'] } } },
          { $group: { _id: null, count: { $sum: 1 } } },
          { $project: { _id: 0, count: 1 } }
        ]),
        StockMovementModel.aggregate([
          { $match: { ...warehouseFilter, ...(Object.keys(dateMatch).length ? { createdAt: dateMatch } : {}) } },
          { $group: { _id: null, movements: { $sum: 1 } } },
          { $project: { _id: 0, movements: 1 } }
        ])
      ]);

    const revenue = revenueAgg[0]?.revenue ?? 0;
    const unitsSold = revenueAgg[0]?.unitsSold ?? 0;
    const totalOrders = orderCountAgg[0]?.total ?? 0;
    const inventory = inventoryAgg[0] ?? { skus: 0, totalUnits: 0, reservedUnits: 0, damagedUnits: 0, inventoryValue: 0 };
    const lowStock = lowStockAgg[0]?.count ?? 0;
    const openPurchaseOrders = outstandingPOAgg[0]?.count ?? 0;
    const openReturns = returnAgg[0]?.count ?? 0;
    const movements = movementAgg[0]?.movements ?? 0;

    return {
      revenue,
      unitsSold,
      averageOrderValue: totalOrders > 0 ? Math.round((revenue / totalOrders) * 100) / 100 : 0,
      totalOrders,
      inventoryValue: Math.round(inventory.inventoryValue * 100) / 100,
      skusInStock: inventory.skus,
      totalUnits: inventory.totalUnits,
      reservedUnits: inventory.reservedUnits,
      damagedUnits: inventory.damagedUnits,
      lowStockItems: lowStock,
      openPurchaseOrders,
      openReturns,
      stockMovements: movements,
      period: { from: query.from ?? null, to: query.to ?? null }
    };
  },

  async salesTrend(query: AnalyticsQuery) {
    const warehouseFilter = query.warehouseId ? { warehouseId: new Types.ObjectId(query.warehouseId) } : {};
    const dateMatch = buildDateMatch(query.from, query.to);
    const match: Record<string, unknown> = {
      deletedAt: null,
      status: { $in: [SalesOrderStatus.DELIVERED, SalesOrderStatus.PARTIALLY_DELIVERED, SalesOrderStatus.SHIPPED] },
      ...warehouseFilter
    };
    if (Object.keys(dateMatch).length) match.placedAt = dateMatch;

    const rows = await SalesOrderModel.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: periodGroup(query.period ?? 'day'),
          revenue: { $sum: '$items.totalPrice' },
          orders: { $sum: 1 },
          units: { $sum: '$items.quantity' }
        }
      },
      { $project: { _id: 0, period: '$_id', revenue: 1, orders: 1, units: 1 } },
      { $sort: { period: 1 } }
    ]);

    return rows.map((row) => ({
      period: (row.period as Date).toISOString(),
      revenue: Math.round(row.revenue * 100) / 100,
      orders: row.orders,
      units: row.units
    }));
  },

  async topProducts(query: AnalyticsQuery) {
    const limit = query.limit ?? 10;
    const warehouseFilter = query.warehouseId ? { warehouseId: new Types.ObjectId(query.warehouseId) } : {};
    const dateMatch = buildDateMatch(query.from, query.to);
    const match: Record<string, unknown> = {
      deletedAt: null,
      status: { $in: [SalesOrderStatus.DELIVERED, SalesOrderStatus.PARTIALLY_DELIVERED, SalesOrderStatus.SHIPPED] },
      ...warehouseFilter
    };
    if (Object.keys(dateMatch).length) match.placedAt = dateMatch;

    const rows = await SalesOrderModel.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          unitsSold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.totalPrice' }
        }
      },
      { $sort: { unitsSold: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          productId: { $toString: '$_id' },
          sku: { $ifNull: ['$product.sku', '-'] },
          name: { $ifNull: ['$product.name', '-'] },
          unitsSold: 1,
          revenue: { $round: ['$revenue', 2] }
        }
      }
    ]);

    return rows;
  },

  async orderStatusBreakdown(query: AnalyticsQuery) {
    const warehouseFilter = query.warehouseId ? { warehouseId: new Types.ObjectId(query.warehouseId) } : {};
    const dateMatch = buildDateMatch(query.from, query.to);
    const match: Record<string, unknown> = { deletedAt: null, ...warehouseFilter };
    if (Object.keys(dateMatch).length) match.placedAt = dateMatch;

    const rows = await SalesOrderModel.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
      { $sort: { count: -1 } }
    ]);

    return rows;
  },

  async warehousePerformance() {
    const rows = await InventoryModel.aggregate([
      { $match: { deletedAt: null } },
      {
        $lookup: {
          from: 'warehouses',
          localField: 'warehouseId',
          foreignField: '_id',
          as: 'warehouse'
        }
      },
      { $unwind: { path: '$warehouse', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$warehouseId',
          name: { $first: { $ifNull: ['$warehouse.name', '-'] } },
          skus: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          reservedUnits: { $sum: '$reservedQuantity' },
          damagedUnits: { $sum: '$damagedQuantity' }
        }
      },
      {
        $project: {
          _id: 0,
          warehouseId: { $toString: '$_id' },
          name: 1,
          skus: 1,
          totalUnits: 1,
          reservedUnits: 1,
          damagedUnits: 1,
          fillRate: {
            $round: [
              {
                $multiply: [
                  {
                    $cond: [
                      { $gt: ['$totalUnits', 0] },
                      { $divide: [{ $subtract: ['$totalUnits', '$reservedUnits'] }, '$totalUnits'] },
                      0
                    ]
                  },
                  100
                ]
              },
              2
            ]
          }
        }
      },
      { $sort: { totalUnits: -1 } }
    ]);

    return rows;
  },

  async inventoryValuationByWarehouse() {
    const rows = await InventoryModel.aggregate([
      { $match: { deletedAt: null } },
      {
        $lookup: {
          from: 'products',
          localField: 'productId',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$warehouseId',
          units: { $sum: '$quantity' },
          valuation: {
            $sum: {
              $multiply: [
                { $ifNull: ['$product.cost', 0] },
                { $max: [{ $subtract: ['$quantity', '$reservedQuantity'] }, 0] }
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'warehouses',
          localField: '_id',
          foreignField: '_id',
          as: 'warehouse'
        }
      },
      { $unwind: { path: '$warehouse', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          warehouseId: { $toString: '$_id' },
          warehouseName: { $ifNull: ['$warehouse.name', '-'] },
          units: 1,
          valuation: { $round: ['$valuation', 2] }
        }
      },
      { $sort: { valuation: -1 } }
    ]);

    return rows;
  },

  async deadStock(days: number, warehouseId?: string) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const warehouseFilter = warehouseId ? { warehouseId: new Types.ObjectId(warehouseId) } : {};

    const rows = await InventoryModel.aggregate([
      { $match: { deletedAt: null, quantity: { $gt: 0 }, ...warehouseFilter } },
      {
        $lookup: {
          from: 'stockmovements',
          let: { productId: '$productId', warehouseId: '$warehouseId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$productId', '$$productId'] },
                    { $eq: ['$warehouseId', '$$warehouseId'] },
                    { $gte: ['$createdAt', cutoff] }
                  ]
                }
              }
            },
            { $count: 'moves' }
          ],
          as: 'moves'
        }
      },
      { $unwind: { path: '$moves', preserveNullAndEmptyArrays: true } },
      { $match: { 'moves.moves': { $in: [null, 0] } } },
      {
        $lookup: {
          from: 'products',
          localField: 'productId',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'warehouses',
          localField: 'warehouseId',
          foreignField: '_id',
          as: 'warehouse'
        }
      },
      { $unwind: { path: '$warehouse', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          sku: { $ifNull: ['$product.sku', '-'] },
          name: { $ifNull: ['$product.name', '-'] },
          warehouse: { $ifNull: ['$warehouse.name', '-'] },
          quantity: 1,
          daysSinceMovement: days,
          estimatedValue: {
            $round: [
              { $multiply: [{ $ifNull: ['$product.cost', 0] }, '$quantity'] },
              2
            ]
          }
        }
      },
      { $sort: { estimatedValue: -1 } }
    ]);

    return rows;
  }
};
