import type { Request } from 'express';
import { Types } from 'mongoose';
import { UserModel, type IUser } from '@modules/users/user.model';
import { userRepository } from '@modules/users/user.repository';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName, Role } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { CreateUserInput, UpdateUserInput } from '@modules/users/user.validation';

function normalizeUserPayload(input: CreateUserInput | UpdateUserInput) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : undefined,
    email: typeof input.email === 'string' ? input.email.toLowerCase().trim() : undefined,
    role: input.role ?? Role.OPERATOR,
    warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : undefined,
    phone: input.phone === '' ? null : input.phone,
    password: typeof input.password === 'string' ? input.password : undefined,
    isActive: typeof input.isActive === 'boolean' ? input.isActive : undefined
  };
}

export const userService = {
  async create(input: CreateUserInput, actor?: AuthUser, req?: Request): Promise<IUser> {
    const payload = normalizeUserPayload(input);

    const email = payload.email!;
    if (await userRepository.findByEmail(email)) {
      throw new ConflictException('A user with this email already exists');
    }

    const user = await userRepository.create({
      name: payload.name!,
      email,
      password: payload.password!,
      role: payload.role!,
      warehouseId: payload.warehouseId,
      phone: payload.phone ?? undefined,
      isActive: payload.isActive ?? true
    });

    EventBus.emit(DomainEvents.USER_CREATED, { userId: user._id.toString(), email: user.email });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.USER,
      entityId: user._id.toString(),
      after: { email: user.email, role: user.role },
      req
    });

    return user;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['name', 'email'],
      filterFields: { role: 'string', isActive: 'boolean', warehouseId: 'id' }
    });
    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      UserModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      UserModel.countDocuments(filter)
    ]);

    return paginateResult({ items: items as unknown as IUser[], total, page, limit });
  },

  async getById(id: string): Promise<IUser> {
    const user = await userRepository.findByIdActive(id);
    if (!user) {
      throw new NotFoundException('User');
    }
    return user;
  },

  async update(
    id: string,
    input: UpdateUserInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IUser> {
    const existing = await userRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('User');
    }

    if (input.email && input.email.toLowerCase() !== existing.email) {
      if (await userRepository.findByEmail(input.email.toLowerCase())) {
        throw new ConflictException('A user with this email already exists');
      }
    }

    const payload = normalizeUserPayload(input);
    const updated = await userRepository.updateById(id, {
      ...payload,
      warehouseId: input.warehouseId === '' ? null : input.warehouseId
    });

    if (!updated) {
      throw new NotFoundException('User');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.USER,
      entityId: id,
      before: { email: existing.email, role: existing.role, isActive: existing.isActive },
      after: { email: updated.email, role: updated.role, isActive: updated.isActive },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await userRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('User');
    }

    await userRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.USER,
      entityId: id,
      before: { email: existing.email, role: existing.role },
      req
    });
  }
};
