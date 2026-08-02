import type { Request } from 'express';
import { Types } from 'mongoose';
import { CategoryModel, type ICategory } from '@modules/categories/category.model';
import { categoryRepository } from '@modules/categories/category.repository';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException, BadRequestException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { CreateCategoryInput, UpdateCategoryInput } from '@modules/categories/category.validation';

function toObjectId(value: string | undefined | null): Types.ObjectId | null {
  return value && Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null;
}

async function buildPath(parentId: string | null): Promise<string> {
  if (!parentId) return '/';
  const parent = await categoryRepository.findByIdActive(parentId);
  if (!parent) throw new NotFoundException('Parent category');
  return `${parent.path}${parent._id.toString()}/`;
}

async function computeLevel(parentId: string | null): Promise<number> {
  if (!parentId) return 0;
  const parent = await categoryRepository.findByIdActive(parentId);
  if (!parent) throw new NotFoundException('Parent category');
  return parent.level + 1;
}

export const categoryService = {
  async create(input: CreateCategoryInput, actor?: AuthUser, req?: Request): Promise<ICategory> {
    const name = input.name.trim();
    const code = input.code.toUpperCase();

    const byName = await categoryRepository.findByName(name);
    if (byName) {
      throw new ConflictException('A category with this name already exists');
    }

    const byCode = await categoryRepository.findByCode(code);
    if (byCode) {
      throw new ConflictException('A category with this code already exists');
    }

    if (input.parentId) {
      const parent = await categoryRepository.findByIdActive(input.parentId);
      if (!parent) {
        throw new NotFoundException('Parent category');
      }
      if (!parent.isActive) {
        throw new BadRequestException('Parent category is not active');
      }
      if (parent.level >= 5) {
        throw new BadRequestException('Maximum category depth (5 levels) reached');
      }
    }

    const level = await computeLevel(input.parentId ?? null);
    const path = await buildPath(input.parentId ?? null);

    const category = await categoryRepository.create({
      name,
      code,
      description: input.description,
      parentId: toObjectId(input.parentId),
      level,
      path,
      isActive: input.isActive ?? true,
      sortOrder: input.sortOrder ?? 0,
      imageUrl: input.imageUrl ?? undefined
    });

    EventBus.emit(DomainEvents.CATEGORY_CREATED, { categoryId: category._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.CATEGORY,
      entityId: category._id.toString(),
      after: { code: category.code, name: category.name },
      req
    });

    return category;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['name', 'code'],
      filterFields: { isActive: 'boolean', parentId: 'string' }
    });
    filter.deletedAt = null;

    if (req.query.parentId === 'null') {
      filter.parentId = null;
    }

    const [items, total] = await Promise.all([
      CategoryModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      CategoryModel.countDocuments(filter)
    ]);

    return paginateResult({ items: items as unknown as ICategory[], total, page, limit });
  },

  async getById(id: string): Promise<ICategory> {
    const category = await categoryRepository.findByIdActive(id);
    if (!category) {
      throw new NotFoundException('Category');
    }
    return category;
  },

  async getTree(): Promise<ICategory[]> {
    const categories = await CategoryModel.find({ isActive: true, deletedAt: null })
      .sort({ level: 1, sortOrder: 1, name: 1 })
      .lean() as unknown as ICategory[];

    const map = new Map<string, ICategory & { children: ICategory[] }>();
    const roots: (ICategory & { children: ICategory[] })[] = [];

    categories.forEach((cat) => {
      map.set(cat._id.toString(), { ...cat, children: [] });
    });

    categories.forEach((cat) => {
      const node = map.get(cat._id.toString())!;
      if (cat.parentId) {
        const parent = map.get(cat.parentId.toString());
        if (parent) {
          parent.children.push(node);
        }
      } else {
        roots.push(node);
      }
    });

    return roots;
  },

  async update(
    id: string,
    input: UpdateCategoryInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<ICategory> {
    const existing = await categoryRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Category');
    }

    if (input.name) {
      const byName = await categoryRepository.findByName(input.name.trim());
      if (byName && byName._id.toString() !== id) {
        throw new ConflictException('A category with this name already exists');
      }
    }

    if (input.code) {
      const byCode = await categoryRepository.findByCode(input.code.toUpperCase());
      if (byCode && byCode._id.toString() !== id) {
        throw new ConflictException('A category with this code already exists');
      }
    }

    if (input.parentId !== undefined) {
      if (input.parentId === id) {
        throw new BadRequestException('A category cannot be its own parent');
      }
      if (input.parentId) {
        const parent = await categoryRepository.findByIdActive(input.parentId);
        if (!parent) {
          throw new NotFoundException('Parent category');
        }
        if (!parent.isActive) {
          throw new BadRequestException('Parent category is not active');
        }
        if (parent.level >= 5) {
          throw new BadRequestException('Maximum category depth (5 levels) reached');
        }
        const wouldCreateCycle = await this.wouldCreateCycle(id, input.parentId);
        if (wouldCreateCycle) {
          throw new BadRequestException('Moving category would create a cycle');
        }
      }
    }

    const before = { name: existing.name, code: existing.code, parentId: existing.parentId?.toString() ?? null, isActive: existing.isActive };

    const updateData: Partial<ICategory> = {
      ...input,
      name: input.name?.trim(),
      code: input.code?.toUpperCase(),
      parentId: input.parentId !== undefined ? toObjectId(input.parentId) : existing.parentId,
      description: input.description ?? existing.description,
      imageUrl: input.imageUrl ?? existing.imageUrl
    };

    if (input.parentId !== undefined && input.parentId !== (existing.parentId?.toString() ?? null)) {
      updateData.level = await computeLevel(input.parentId ?? null);
      updateData.path = await buildPath(input.parentId ?? null);
    }

    const updated = await categoryRepository.updateById(id, updateData);
    if (!updated) {
      throw new NotFoundException('Category');
    }

    if (input.parentId !== undefined && input.parentId !== (existing.parentId?.toString() ?? null)) {
      await this.updateDescendantsPaths(updated);
    }

    EventBus.emit(DomainEvents.CATEGORY_UPDATED, { categoryId: updated._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.CATEGORY,
      entityId: id,
      before,
      after: { name: updated.name, code: updated.code, parentId: updated.parentId?.toString() ?? null, isActive: updated.isActive },
      req
    });

    return updated;
  },

  async wouldCreateCycle(categoryId: string, newParentId: string): Promise<boolean> {
    let currentId: string | null = newParentId;
    while (currentId) {
      if (currentId === categoryId) return true;
      const parent = await categoryRepository.findByIdActive(currentId);
      currentId = parent?.parentId?.toString() ?? null;
    }
    return false;
  },

  async updateDescendantsPaths(category: ICategory): Promise<void> {
    const children = await categoryRepository.findChildren(category._id.toString());
    for (const child of children) {
      child.path = `${category.path}${category._id.toString()}/`;
      child.level = category.level + 1;
      await categoryRepository.updateById(child._id.toString(), { path: child.path, level: child.level });
      await this.updateDescendantsPaths(child);
    }
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await categoryRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Category');
    }

    const hasChildren = await categoryRepository.hasChildren(id);
    if (hasChildren) {
      throw new ConflictException('Cannot delete category with subcategories. Move or delete subcategories first.');
    }

    await categoryRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.CATEGORY,
      entityId: id,
      before: { name: existing.name, code: existing.code },
      req
    });
  }
};