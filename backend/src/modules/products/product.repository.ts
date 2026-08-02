import { BaseRepository } from '@core/interfaces';
import { ProductModel, type IProduct } from '@modules/products/product.model';
import type { FilterQuery } from 'mongoose';

export class ProductRepository extends BaseRepository<IProduct> {
  constructor() {
    super(ProductModel);
  }

  async findBySku(sku: string): Promise<IProduct | null> {
    return ProductModel.findOne({
      sku: sku.toUpperCase(),
      deletedAt: null
    }) as unknown as Promise<IProduct | null>;
  }

  async findByBarcode(barcode: string): Promise<IProduct | null> {
    return ProductModel.findOne({
      barcode,
      deletedAt: null
    }) as unknown as Promise<IProduct | null>;
  }

  async findByIdActive(id: string): Promise<IProduct | null> {
    return ProductModel.findOne({
      _id: id,
      deletedAt: null
    }) as unknown as Promise<IProduct | null>;
  }

  async softDelete(id: string): Promise<IProduct | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IProduct>): Promise<number> {
    return ProductModel.countDocuments(filter);
  }
}

export const productRepository = new ProductRepository();
