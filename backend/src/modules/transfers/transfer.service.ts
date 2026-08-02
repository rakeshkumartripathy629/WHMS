import type { Request } from 'express';
import { Types } from 'mongoose';
import { transferRepository } from './transfer.repository';
import type { ITransfer, ITransferItem } from './transfer.model';
import type { CreateTransferInput, UpdateTransferInput } from './transfer.validation';
import { TransferStatus } from '@shared/enums';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';

function normalizeTransferItems(
  items: CreateTransferInput['items'] | UpdateTransferInput['items']
): ITransferItem[] {
  return (items ?? []).map((item) => ({
    productId: new Types.ObjectId(item.productId),
    quantity: item.quantity,
    notes: item.notes === '' ? null : item.notes
  }));
}

export const transferService = {
  async create(input: CreateTransferInput, actor?: AuthUser, req?: Request): Promise<ITransfer> {
    const payload = {
      transferNumber: input.transferNumber.trim().toUpperCase(),
      sourceWarehouseId: new Types.ObjectId(input.sourceWarehouseId),
      destinationWarehouseId: new Types.ObjectId(input.destinationWarehouseId),
      items: normalizeTransferItems(input.items),
      status: input.status ?? TransferStatus.PENDING,
      initiatedAt: new Date(),
      shippedAt: input.shippedAt ?? null,
      receivedAt: input.receivedAt ?? null,
      notes: input.notes === '' ? null : input.notes,
      isActive: true
    };

    if (await transferRepository.findByTransferNumber(payload.transferNumber)) {
      throw new ConflictException('A transfer with this number already exists');
    }

    const created = await transferRepository.create(payload as Partial<ITransfer>);

    EventBus.emit(DomainEvents.STOCK_TRANSFERRED, { transferId: created._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.TRANSFER,
      entityId: created._id.toString(),
      after: { transferNumber: created.transferNumber, status: created.status },
      req
    });

    return created;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['transferNumber'],
      filterFields: { sourceWarehouseId: 'id', destinationWarehouseId: 'id', status: 'string' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      transferRepository.find(filter, { sort, limit, skip }) as Promise<ITransfer[]>,
      transferRepository.countByFilter(filter)
    ]);

    return paginateResult({ items, total, page, limit });
  },

  async getById(id: string): Promise<ITransfer> {
    const transfer = await transferRepository.findByIdActive(id);
    if (!transfer) {
      throw new NotFoundException('Transfer');
    }
    return transfer;
  },

  async update(
    id: string,
    input: UpdateTransferInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<ITransfer> {
    const existing = await transferRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Transfer');
    }

    if (input.transferNumber && input.transferNumber.toUpperCase() !== existing.transferNumber) {
      if (await transferRepository.findByTransferNumber(input.transferNumber)) {
        throw new ConflictException('A transfer with this number already exists');
      }
    }

    const updated = await transferRepository.updateById(id, {
      transferNumber: input.transferNumber?.trim().toUpperCase() ?? existing.transferNumber,
      sourceWarehouseId: input.sourceWarehouseId
        ? new Types.ObjectId(input.sourceWarehouseId)
        : existing.sourceWarehouseId,
      destinationWarehouseId: input.destinationWarehouseId
        ? new Types.ObjectId(input.destinationWarehouseId)
        : existing.destinationWarehouseId,
      items: input.items ? normalizeTransferItems(input.items) : existing.items,
      status: input.status ?? existing.status,
      shippedAt: input.shippedAt === undefined ? existing.shippedAt : input.shippedAt,
      receivedAt: input.receivedAt === undefined ? existing.receivedAt : input.receivedAt,
      notes: input.notes === '' ? null : (input.notes ?? existing.notes)
    });

    if (!updated) {
      throw new NotFoundException('Transfer');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.TRANSFER,
      entityId: id,
      before: { transferNumber: existing.transferNumber, status: existing.status },
      after: { transferNumber: updated.transferNumber, status: updated.status },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await transferRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Transfer');
    }

    await transferRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.TRANSFER,
      entityId: id,
      before: { transferNumber: existing.transferNumber, status: existing.status },
      req
    });
  }
};
