import type { Request } from 'express';
import { Types } from 'mongoose';
import { InventoryModel } from '@modules/inventory/inventory.model';
import { ProductModel } from '@modules/products/product.model';
import { SalesOrderModel } from '@modules/sales-orders/sales-order.model';
import { PurchaseOrderModel } from '@modules/purchase-orders/purchase-order.model';
import { StockMovementModel } from '@modules/inventory/stock-movement.model';
import { WarehouseModel } from '@modules/warehouses/warehouse.model';
import {
  exportContentType,
  exportFileExtension,
  exportToBuffer,
  type ExportColumn
} from '@shared/services/export.service';
import { BadRequestException } from '@core/exceptions';
import type {
  InventoryReportQuery,
  MovementReportQuery,
  PurchaseReportQuery,
  ReportFormat,
  SalesReportQuery
} from '@modules/reports/report.validation';

type ReportData = Array<Record<string, unknown>>;

const DATE_ISO = (d: Date | undefined): string | undefined =>
  d ? d.toISOString() : undefined;

function buildDateFilter(from?: Date, to?: Date): Record<string, unknown> {
  if (!from && !to) return {};
  const range: Record<string, unknown> = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  return range;
}

async function buildInventoryRows(query: InventoryReportQuery): Promise<ReportData> {
  const match: Record<string, unknown> = { deletedAt: null };
  if (query.warehouseId) match.warehouseId = new Types.ObjectId(query.warehouseId);
  if (query.categoryId) {
    const productIds = await ProductModel.find({ categoryId: query.categoryId, deletedAt: null })
      .select('_id')
      .lean();
    match.productId = { $in: productIds.map((p) => p._id) };
  }

  const rows = await InventoryModel.aggregate([
    { $match: match },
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
        productName: { $ifNull: ['$product.name', '-'] },
        warehouseName: { $ifNull: ['$warehouse.name', '-'] },
        quantity: 1,
        reservedQuantity: 1,
        available: { $max: [{ $subtract: ['$quantity', '$reservedQuantity'] }, 0] },
        damagedQuantity: 1,
        minStock: 1,
        reorderPoint: 1,
        unitCost: { $ifNull: ['$product.cost', 0] },
        valuation: {
          $multiply: [{ $ifNull: ['$product.cost', 0] }, { $max: [{ $subtract: ['$quantity', '$reservedQuantity'] }, 0] }]
        }
      }
    },
    { $sort: { productName: 1 } }
  ]);

  if (query.status) {
    return rows.filter((row) => {
      const available = (row.available as number) ?? 0;
      const min = (row.minStock as number) ?? 0;
      switch (query.status) {
        case 'OUT_OF_STOCK':
          return available <= 0;
        case 'LOW_STOCK':
          return available > 0 && available <= min;
        case 'IN_STOCK':
          return available > min;
        case 'DAMAGED':
          return (row.damagedQuantity as number) > 0;
        default:
          return true;
      }
    }) as unknown as ReportData;
  }

  return rows as unknown as ReportData;
}

async function buildSalesRows(query: SalesReportQuery): Promise<ReportData> {
  const match: Record<string, unknown> = { deletedAt: null };
  const dateFilter = buildDateFilter(query.from, query.to);
  if (Object.keys(dateFilter).length > 0) match.placedAt = dateFilter;
  if (query.warehouseId) match.warehouseId = new Types.ObjectId(query.warehouseId);
  if (query.status) match.status = query.status;

  const rows = await SalesOrderModel.aggregate([
    { $match: match },
    { $unwind: '$items' },
    {
      $group: {
        _id: {
          orderNumber: '$orderNumber',
          status: '$status'
        },
        items: { $sum: 1 },
        units: { $sum: '$items.quantity' },
        revenue: { $sum: '$items.totalPrice' },
        placedAt: { $first: '$placedAt' }
      }
    },
    { $project: { _id: 0, orderNumber: '$_id.orderNumber', status: '$_id.status', items: 1, units: 1, revenue: 1, placedAt: 1 } },
    { $sort: { placedAt: -1 } }
  ]);

  return rows as unknown as ReportData;
}

async function buildPurchaseRows(query: PurchaseReportQuery): Promise<ReportData> {
  const match: Record<string, unknown> = { deletedAt: null };
  const dateFilter = buildDateFilter(query.from, query.to);
  if (Object.keys(dateFilter).length > 0) match.placedAt = dateFilter;
  if (query.supplierId) match.supplierId = new Types.ObjectId(query.supplierId);
  if (query.warehouseId) match.warehouseId = new Types.ObjectId(query.warehouseId);
  if (query.status) match.status = query.status;

  const rows = await PurchaseOrderModel.aggregate([
    { $match: match },
    { $unwind: '$items' },
    {
      $group: {
        _id: { orderNumber: '$orderNumber', status: '$status' },
        lines: { $sum: 1 },
        units: { $sum: '$items.quantity' },
        spend: { $sum: '$items.totalPrice' },
        placedAt: { $first: '$placedAt' }
      }
    },
    { $project: { _id: 0, orderNumber: '$_id.orderNumber', status: '$_id.status', lines: 1, units: 1, spend: 1, placedAt: 1 } },
    { $sort: { placedAt: -1 } }
  ]);

  return rows as unknown as ReportData;
}

async function buildMovementRows(query: MovementReportQuery): Promise<ReportData> {
  const match: Record<string, unknown> = {};
  if (query.warehouseId) match.warehouseId = new Types.ObjectId(query.warehouseId);
  if (query.productId) match.productId = new Types.ObjectId(query.productId);
  if (query.type) match.type = query.type;
  const dateFilter = buildDateFilter(query.from, query.to);
  if (Object.keys(dateFilter).length > 0) match.createdAt = dateFilter;

  const rows = await StockMovementModel.aggregate([
    { $match: match },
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
      $project: {
        _id: 0,
        productSku: { $ifNull: ['$product.sku', '-'] },
        type: 1,
        quantity: 1,
        referenceType: 1,
        referenceId: { $toString: '$referenceId' },
        warehouseId: { $toString: '$warehouseId' },
        createdAt: 1
      }
    },
    { $sort: { createdAt: -1 } },
    { $limit: 5000 }
  ]);

  return rows as unknown as ReportData;
}

const INVENTORY_COLUMNS: ExportColumn[] = [
  { header: 'SKU', key: 'sku', width: 18 },
  { header: 'Product', key: 'productName', width: 30 },
  { header: 'Warehouse', key: 'warehouseName', width: 24 },
  { header: 'Quantity', key: 'quantity', width: 10 },
  { header: 'Reserved', key: 'reservedQuantity', width: 10 },
  { header: 'Available', key: 'available', width: 10 },
  { header: 'Damaged', key: 'damagedQuantity', width: 10 },
  { header: 'Unit Cost', key: 'unitCost', width: 12 },
  { header: 'Valuation', key: 'valuation', width: 14 }
];

const SALES_COLUMNS: ExportColumn[] = [
  { header: 'Order Number', key: 'orderNumber', width: 18 },
  { header: 'Status', key: 'status', width: 18 },
  { header: 'Lines', key: 'items', width: 8 },
  { header: 'Units', key: 'units', width: 8 },
  { header: 'Revenue', key: 'revenue', width: 14 },
  { header: 'Placed At', key: 'placedAt', width: 22 }
];

const PURCHASE_COLUMNS: ExportColumn[] = [
  { header: 'Order Number', key: 'orderNumber', width: 18 },
  { header: 'Status', key: 'status', width: 18 },
  { header: 'Lines', key: 'lines', width: 8 },
  { header: 'Units', key: 'units', width: 8 },
  { header: 'Spend', key: 'spend', width: 14 },
  { header: 'Placed At', key: 'placedAt', width: 22 }
];

const MOVEMENT_COLUMNS: ExportColumn[] = [
  { header: 'SKU', key: 'productSku', width: 18 },
  { header: 'Type', key: 'type', width: 22 },
  { header: 'Qty', key: 'quantity', width: 8 },
  { header: 'Reference', key: 'referenceType', width: 20 },
  { header: 'Warehouse', key: 'warehouseId', width: 24 },
  { header: 'At', key: 'createdAt', width: 22 }
];

export interface ReportResult {
  data: ReportData;
  meta: { title: string; format: ReportFormat; generatedAt: string };
}

function serializeRows(rows: ReportData): ReportData {
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
      if (value instanceof Date) {
        out[key] = value.toISOString();
      } else if (typeof value === 'object' && value !== null) {
        out[key] = JSON.stringify(value);
      } else {
        out[key] = value;
      }
    }
    return out;
  });
}

export const reportService = {
  async inventory(query: InventoryReportQuery): Promise<ReportResult> {
    const rows = await buildInventoryRows(query);
    return {
      data: rows,
      meta: { title: 'Inventory Valuation Report', format: query.format ?? 'json', generatedAt: new Date().toISOString() }
    };
  },

  async sales(query: SalesReportQuery): Promise<ReportResult> {
    const rows = await buildSalesRows(query);
    return {
      data: rows,
      meta: { title: 'Sales Report', format: query.format ?? 'json', generatedAt: new Date().toISOString() }
    };
  },

  async purchases(query: PurchaseReportQuery): Promise<ReportResult> {
    const rows = await buildPurchaseRows(query);
    return {
      data: rows,
      meta: { title: 'Purchase Report', format: query.format ?? 'json', generatedAt: new Date().toISOString() }
    };
  },

  async movements(query: MovementReportQuery): Promise<ReportResult> {
    const rows = await buildMovementRows(query);
    return {
      data: rows,
      meta: { title: 'Stock Movement Report', format: query.format ?? 'json', generatedAt: new Date().toISOString() }
    };
  },

  async lowStock(): Promise<ReportResult> {
    const match: Record<string, unknown> = {
      deletedAt: null,
      $expr: {
        $and: [
          { $gt: ['$quantity', 0] },
          { $lte: ['$quantity', { $ifNull: ['$reorderPoint', '$minStock'] }] }
        ]
      }
    };

    const rows = await InventoryModel.aggregate([
      { $match: match },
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
          productName: { $ifNull: ['$product.name', '-'] },
          warehouseName: { $ifNull: ['$warehouse.name', '-'] },
          quantity: 1,
          reservedQuantity: 1,
          available: { $max: [{ $subtract: ['$quantity', '$reservedQuantity'] }, 0] },
          reorderPoint: 1
        }
      },
      { $sort: { available: 1 } }
    ]);

    return {
      data: rows as unknown as ReportData,
      meta: { title: 'Low Stock Report', format: 'json', generatedAt: new Date().toISOString() }
    };
  },

  async warehouseSummary(): Promise<ReportResult> {
    const rows = await WarehouseModel.aggregate([
      { $match: { deletedAt: null } },
      {
        $lookup: {
          from: 'inventories',
          localField: '_id',
          foreignField: 'warehouseId',
          as: 'inventory'
        }
      },
      {
        $project: {
          _id: 0,
          code: 1,
          name: 1,
          status: 1,
          skus: { $size: '$inventory' },
          totalUnits: { $sum: '$inventory.quantity' },
          reservedUnits: { $sum: '$inventory.reservedQuantity' },
          capacityUsed: '$capacity.used',
          capacityTotal: '$capacity.total'
        }
      },
      { $sort: { name: 1 } }
    ]);

    return {
      data: rows as unknown as ReportData,
      meta: { title: 'Warehouse Performance Report', format: 'json', generatedAt: new Date().toISOString() }
    };
  },

  getColumns(title: string): ExportColumn[] {
    switch (title) {
      case 'Inventory Valuation Report':
        return INVENTORY_COLUMNS;
      case 'Sales Report':
        return SALES_COLUMNS;
      case 'Purchase Report':
        return PURCHASE_COLUMNS;
      case 'Stock Movement Report':
        return MOVEMENT_COLUMNS;
      default:
        return [];
    }
  }
};

export async function renderReportResponse(result: ReportResult): Promise<{
  buffer: Buffer;
  contentType: string;
  extension: string;
}> {
  const format = result.meta.format;
  if (format === 'json') {
    return {
      buffer: Buffer.from(JSON.stringify(result.data, null, 2), 'utf8'),
      contentType: 'application/json',
      extension: '.json'
    };
  }

  const columns = reportService.getColumns(result.meta.title);
  if (columns.length === 0) {
    throw new BadRequestException(`No export columns defined for report: ${result.meta.title}`);
  }

  const buffer = await exportToBuffer(format, serializeRows(result.data), columns, {
    title: result.meta.title,
    sheetName: result.meta.title.slice(0, 31)
  });

  return {
    buffer,
    contentType: exportContentType(format),
    extension: exportFileExtension(format)
  };
}

export async function renderReport(_req: Request, result: ReportResult): Promise<{
  buffer: Buffer;
  contentType: string;
  extension: string;
}> {
  return renderReportResponse(result);
}

export { DATE_ISO };
