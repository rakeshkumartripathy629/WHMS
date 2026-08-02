import { BaseRepository } from '@core/interfaces';
import { CategoryModel, type ICategory } from '@modules/categories/category.model';
import type { FilterQuery } from 'mongoose';

export class CategoryRepository extends BaseRepository<ICategory> {
  constructor() {
    super(CategoryModel);
  }

  async findByCode(code: string): Promise<ICategory | null> {
    return CategoryModel.findOne({ code: code.toUpperCase(), deletedAt: null }) as unknown as Promise<ICategory | null>;
  }

  async findByName(name: string): Promise<ICategory | null> {
    return CategoryModel.findOne({ name, deletedAt: null }) as unknown as Promise<ICategory | null>;
  }

  async findByIdActive(id: string): Promise<ICategory | null> {
    return CategoryModel.findOne({ _id: id, deletedAt: null }) as unknown as Promise<ICategory | null>;
  }

  async findChildren(parentId: string): Promise<ICategory[]> {
    return CategoryModel.find({ parentId, isActive: true, deletedAt: null }).sort({ sortOrder: 1, name: 1 }).lean() as unknown as Promise<ICategory[]>;
  }

  async findRootCategories(): Promise<ICategory[]> {
    return CategoryModel.find({ parentId: null, isActive: true, deletedAt: null }).sort({ sortOrder: 1, name: 1 }).lean() as unknown as Promise<ICategory[]>;
  }

  async findByPath(path: string): Promise<ICategory[]> {
    return CategoryModel.find({ path: { $regex: `^${path}` }, deletedAt: null }).sort({ level: 1, sortOrder: 1, name: 1 }).lean() as unknown as Promise<ICategory[]>;
  }

  async softDelete(id: string): Promise<ICategory | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<ICategory>): Promise<number> {
    return CategoryModel.countDocuments(filter);
  }

  async hasChildren(id: string): Promise<boolean> {
    const count = await CategoryModel.countDocuments({ parentId: id, deletedAt: null });
    return count > 0;
  }
}

export const categoryRepository = new CategoryRepository();