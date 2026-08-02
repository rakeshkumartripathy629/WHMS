import type { Request } from 'express';
import { Types } from 'mongoose';
import { reservationRepository } from './reservation.repository';
import { type IReservation, type IReservationItem } from './reservation.model';
import type { CreateReservationInput, UpdateReservationInput } from './reservation.validation';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { BadRequestException, ConflictException, NotFoundException } from '@core/exceptions';
import { auditService } from '@modules/audit-logs/audit-log.service';
import {
  AuditAction,
  EntityName,
  InventoryMovementType,
  NotificationChannel,
  NotificationType,
  ReservationStatus
} from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import { inventoryRepository } from '@modules/inventory/inventory.repository';
import { stockMovementService } from '@modules/inventory/stock-movement.service';
import { inventoryLockService } from '@shared/services/inventory.lock.service';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { socketManager, SOCKET_EVENTS } from '@shared/services/realtime.service';
import { notificationService } from '@modules/notifications/notification.service';
import { userRepository } from '@modules/users/user.repository';
import { env } from '@config/env';

const DEFAULT_EXPIRES_IN_MIN = env.security.reservationExpiresInMin;

function normalizeReservationItems(
  items: CreateReservationInput['items'] | UpdateReservationInput['items']
): IReservationItem[] {
  return (items ?? []).map((item) => ({
    productId: new Types.ObjectId(item.productId),
    quantity: item.quantity,
    notes: item.notes === '' ? null : item.notes
  }));
}

function computeExpiresAt(explicit?: Date | null): Date {
  if (explicit) return new Date(explicit);
  return new Date(Date.now() + DEFAULT_EXPIRES_IN_MIN * 60 * 1000);
}

interface StockDelta {
  productId: Types.ObjectId;
  warehouseId: Types.ObjectId;
  delta: number;
}

async function reserveStock(items: IReservationItem[], warehouseId: Types.ObjectId): Promise<StockDelta[]> {
  const deltas: StockDelta[] = [];

  try {
    for (const item of items) {
      const productId = item.productId.toString();
      const warehouseIdStr = warehouseId.toString();

      await inventoryLockService.withLock(productId, warehouseIdStr, async () => {
        const inventory = await inventoryRepository.findByProductWarehouse(productId, warehouseIdStr);
        if (!inventory) {
          throw new NotFoundException('Inventory record for product');
        }
        const available = inventory.quantity - inventory.reservedQuantity;
        if (available < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for product ${productId}: available ${available}, requested ${item.quantity}`
          );
        }
        await inventoryRepository.incrementReserved(productId, warehouseIdStr, item.quantity);
      });

      deltas.push({ productId: new Types.ObjectId(productId), warehouseId, delta: item.quantity });
    }
  } catch (error) {
    for (const delta of deltas) {
      await inventoryRepository
        .incrementReserved(delta.productId.toString(), warehouseId.toString(), -delta.delta)
        .catch(() => null);
    }
    throw error;
  }

  return deltas;
}

async function releaseStock(reservation: IReservation): Promise<void> {
  for (const item of reservation.items) {
    const productId = item.productId.toString();
    const warehouseId = reservation.warehouseId.toString();

    await inventoryLockService.withLock(productId, warehouseId, async () => {
      const inventory = await inventoryRepository.findByProductWarehouse(productId, warehouseId);
      if (!inventory) return;
      const nextReserved = Math.max(0, inventory.reservedQuantity - item.quantity);
      await inventoryRepository.incrementReserved(productId, warehouseId, -item.quantity);
      await stockMovementService.record({
        productId,
        warehouseId,
        type: InventoryMovementType.RESERVATION_RELEASED,
        quantity: item.quantity,
        batchNumber: inventory.batchNumber ?? null,
        balanceAfter: inventory.quantity,
        reservedAfter: nextReserved,
        note: `Released reservation ${reservation.reservationNumber}`,
        referenceType: 'Reservation',
        referenceId: reservation._id
      });
    });
  }
}

async function releaseAndFinalize(
  reservation: IReservation,
  status: ReservationStatus,
  field: 'releasedAt' | 'expiredAt',
  actor?: AuthUser
): Promise<void> {
  await releaseStock(reservation);

  const update: Record<string, unknown> = { status, [field]: new Date(), isActive: true };
  if (status === ReservationStatus.EXPIRED) {
    update.expiredAt = new Date();
  }

  await reservationRepository.updateById(reservation._id.toString(), update);

  EventBus.emit(DomainEvents.RESERVATION_RELEASED, {
    reservationId: reservation._id.toString(),
    status
  });

  const detail = {
    reservationNumber: reservation.reservationNumber,
    status,
    items: reservation.items.map((item) => ({
      productId: item.productId.toString(),
      quantity: item.quantity
    }))
  };

  socketManager.emitToWarehouse(
    reservation.warehouseId.toString(),
    SOCKET_EVENTS.INVENTORY_UPDATED,
    { type: status, reservationId: reservation._id.toString() }
  );

  const adminIds = await userRepository.findActiveIdsByRole('ADMIN').catch(() => []);
  for (const userId of adminIds) {
    void notificationService.create({
      userId,
      type: status === ReservationStatus.EXPIRED ? NotificationType.WARNING : NotificationType.INFO,
      channel: NotificationChannel.IN_APP,
      title: `Reservation ${status === ReservationStatus.EXPIRED ? 'expired' : 'released'}`,
      message: `Reservation ${reservation.reservationNumber} has been ${status === ReservationStatus.EXPIRED ? 'expired and its stock released' : 'released and stock restored'}`,
      data: detail,
      warehouseId: reservation.warehouseId.toString()
    });
  }

  void auditService.log({
    user: actor,
    action: AuditAction.UPDATE,
    entity: EntityName.RESERVATION,
    entityId: reservation._id.toString(),
    before: { reservationNumber: reservation.reservationNumber, status: reservation.status },
    after: detail,
    metadata: { source: status === ReservationStatus.EXPIRED ? 'scheduler' : 'manual' }
  });
}

export const reservationService = {
  async create(
    input: CreateReservationInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IReservation> {
    const payload = {
      reservationNumber: input.reservationNumber.trim().toUpperCase(),
      warehouseId: new Types.ObjectId(input.warehouseId),
      customerId: input.customerId ? new Types.ObjectId(input.customerId) : null,
      items: normalizeReservationItems(input.items),
      status: input.status ?? undefined,
      notes: input.notes === '' ? null : input.notes,
      reservedAt: new Date(),
      isActive: true
    };

    if (await reservationRepository.findByReservationNumber(payload.reservationNumber)) {
      throw new ConflictException('A reservation with this number already exists');
    }

    if (payload.status && payload.status !== ReservationStatus.ACTIVE) {
      throw new BadRequestException('New reservations must be created with ACTIVE status');
    }

    const deltas = await reserveStock(payload.items, payload.warehouseId);

    const expiresAt = computeExpiresAt(input.expiresAt);
    const created = await reservationRepository.create({
      ...(payload as Partial<IReservation>),
      expiresAt
    });

    for (const delta of deltas) {
      await stockMovementService.record({
        productId: delta.productId,
        warehouseId: delta.warehouseId,
        type: InventoryMovementType.RESERVED,
        quantity: delta.delta,
        balanceAfter: 0,
        reservedAfter: delta.delta,
        note: `Reserved for ${created.reservationNumber}`,
        referenceType: 'Reservation',
        referenceId: created._id
      });
    }

    EventBus.emit(DomainEvents.STOCK_RESERVED, {
      reservationId: created._id.toString()
    });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.RESERVATION,
      entityId: created._id.toString(),
      after: { reservationNumber: created.reservationNumber, status: created.status, expiresAt },
      req
    });

    return created;
  },

  async list(req: Request) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['reservationNumber'],
      filterFields: { warehouseId: 'id', customerId: 'id', status: 'string' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      reservationRepository.find(filter, { sort, limit, skip }) as Promise<IReservation[]>,
      reservationRepository.countByFilter(filter)
    ]);

    return paginateResult({ items, total, page, limit });
  },

  async getById(id: string): Promise<IReservation> {
    const reservation = await reservationRepository.findByIdActive(id);
    if (!reservation) {
      throw new NotFoundException('Reservation');
    }
    return reservation;
  },

  async update(
    id: string,
    input: UpdateReservationInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IReservation> {
    const existing = await reservationRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Reservation');
    }

    if (
      input.reservationNumber &&
      input.reservationNumber.toUpperCase() !== existing.reservationNumber
    ) {
      if (await reservationRepository.findByReservationNumber(input.reservationNumber)) {
        throw new ConflictException('A reservation with this number already exists');
      }
    }

    const newItems = input.items ? normalizeReservationItems(input.items) : existing.items;

    if (existing.status === ReservationStatus.ACTIVE && input.items) {
      await this.syncReservedStock(existing, newItems);
    }

    const updated = await reservationRepository.updateById(id, {
      reservationNumber:
        input.reservationNumber?.trim().toUpperCase() ?? existing.reservationNumber,
      warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : existing.warehouseId,
      customerId: input.customerId ? new Types.ObjectId(input.customerId) : existing.customerId,
      items: input.items ? newItems : existing.items,
      status: input.status ?? existing.status,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : existing.expiresAt,
      notes: input.notes === '' ? null : (input.notes ?? existing.notes)
    });

    if (!updated) {
      throw new NotFoundException('Reservation');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.RESERVATION,
      entityId: id,
      before: { reservationNumber: existing.reservationNumber, status: existing.status },
      after: { reservationNumber: updated.reservationNumber, status: updated.status },
      req
    });

    return updated;
  },

  async syncReservedStock(existing: IReservation, newItems: IReservationItem[]): Promise<void> {
    const deltaMap = new Map<string, number>();
    for (const item of existing.items) {
      const key = item.productId.toString();
      deltaMap.set(key, (deltaMap.get(key) ?? 0) - item.quantity);
    }
    for (const item of newItems) {
      const key = item.productId.toString();
      deltaMap.set(key, (deltaMap.get(key) ?? 0) + item.quantity);
    }

    for (const [productId, delta] of deltaMap) {
      if (delta === 0) continue;
      const warehouseId = existing.warehouseId.toString();

      await inventoryLockService.withLock(productId, warehouseId, async () => {
        const inventory = await inventoryRepository.findByProductWarehouse(productId, warehouseId);
        if (!inventory) {
          throw new NotFoundException('Inventory record for product');
        }
        if (delta > 0 && inventory.quantity - inventory.reservedQuantity < delta) {
          throw new BadRequestException(
            `Insufficient stock for product ${productId} during reservation update`
          );
        }
        await inventoryRepository.incrementReserved(productId, warehouseId, delta);
      });

      await stockMovementService.record({
        productId,
        warehouseId,
        type: delta > 0 ? InventoryMovementType.RESERVED : InventoryMovementType.RESERVATION_RELEASED,
        quantity: Math.abs(delta),
        reservedAfter: 0,
        balanceAfter: 0,
        note: `Reservation ${existing.reservationNumber} updated`,
        referenceType: 'Reservation',
        referenceId: existing._id
      });
    }
  },

  async release(id: string, actor?: AuthUser, _req?: Request): Promise<IReservation> {
    const existing = await reservationRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Reservation');
    }
    if (existing.status !== ReservationStatus.ACTIVE) {
      throw new BadRequestException('Only active reservations can be released');
    }

    await releaseAndFinalize(existing, ReservationStatus.RELEASED, 'releasedAt', actor);

    return (await reservationRepository.findByIdActive(id))!;
  },

  async expireOverdue(now = new Date()): Promise<number> {
    const overdue = await reservationRepository.findOverdueActive(now);
    let expired = 0;

    for (const reservation of overdue) {
      try {
        await releaseAndFinalize(reservation, ReservationStatus.EXPIRED, 'expiredAt');
        expired++;
      } catch {
        // Keep the reservation in ACTIVE state on failure so it retries on the next tick.
      }
    }

    if (expired > 0) {
      socketManager.broadcast(SOCKET_EVENTS.INVENTORY_UPDATED, {
        type: 'reservations-expired',
        count: expired
      });
    }

    return expired;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await reservationRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Reservation');
    }

    if (existing.status === ReservationStatus.ACTIVE) {
      await this.release(id, actor, req);
    }

    await reservationRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.RESERVATION,
      entityId: id,
      before: { reservationNumber: existing.reservationNumber, status: existing.status },
      req
    });
  }
};
