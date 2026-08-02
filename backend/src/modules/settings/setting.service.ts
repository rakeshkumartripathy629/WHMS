import type { Request } from 'express';
import { SettingModel, type ISetting } from '@modules/settings/setting.model';
import { NotFoundException, ConflictException } from '@core/exceptions';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { UpsertSettingInput, UpdateSettingInput } from '@modules/settings/setting.validation';

export const settingService = {
  async upsert(
    input: UpsertSettingInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<ISetting> {
    const existing = await SettingModel.findOne({ key: input.key, group: input.group }).lean();

    if (existing) {
      const updated = await SettingModel.findByIdAndUpdate(
        existing._id,
        {
          value: input.value,
          label: input.label ?? existing.label,
          description: input.description ?? existing.description,
          isSecret: input.isSecret ?? existing.isSecret,
          updatedBy: actor?.id ? (actor.id as unknown as typeof existing.updatedBy) : undefined
        },
        { new: true }
      ).lean();

      if (!updated) {
        throw new NotFoundException('Setting');
      }

      void auditService.log({
        user: actor,
        action: AuditAction.UPDATE,
        entity: EntityName.SETTING,
        entityId: updated._id.toString(),
        before: { key: existing.key, group: existing.group },
        after: { key: updated.key, group: updated.group },
        req
      });

      return updated as unknown as ISetting;
    }

    const created = await SettingModel.create({
      key: input.key,
      group: input.group,
      value: input.value,
      label: input.label,
      description: input.description,
      isSecret: input.isSecret ?? false,
      updatedBy: actor?.id ?? null
    });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.SETTING,
      entityId: created._id.toString(),
      after: { key: created.key, group: created.group },
      req
    });

    return created.toObject() as unknown as ISetting;
  },

  async update(
    id: string,
    input: UpdateSettingInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<ISetting> {
    const existing = await SettingModel.findById(id).lean();
    if (!existing) {
      throw new NotFoundException('Setting');
    }

    const updated = await SettingModel.findByIdAndUpdate(
      id,
      {
        value: input.value,
        label: input.label ?? existing.label,
        description: input.description ?? existing.description,
        isSecret: input.isSecret ?? existing.isSecret,
        updatedBy: actor?.id ?? existing.updatedBy
      },
      { new: true }
    ).lean();

    if (!updated) {
      throw new NotFoundException('Setting');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.SETTING,
      entityId: id,
      before: { key: existing.key, group: existing.group },
      after: { key: updated.key, group: updated.group },
      req
    });

    return updated as unknown as ISetting;
  },

  async list(options: { group?: string; includeSecrets?: boolean }) {
    const filter: Record<string, unknown> = {};
    if (options.group) filter.group = options.group;

    const items = await SettingModel.find(filter).sort({ group: 1, key: 1 }).lean();

    if (!options.includeSecrets) {
      for (const item of items) {
        if (item.isSecret) (item as { value?: unknown }).value = '••••••••';
      }
    }

    return items;
  },

  async getByKey(key: string): Promise<ISetting | null> {
    return SettingModel.findOne({ key }).lean() as unknown as ISetting | null;
  },

  async getByGroup(group: string): Promise<ISetting[]> {
    return SettingModel.find({ group }).lean() as unknown as ISetting[];
  },

  async getValue<T>(key: string, fallback: T): Promise<T> {
    const setting = await this.getByKey(key);
    if (!setting || setting.value === undefined || setting.value === null) {
      return fallback;
    }
    return setting.value as T;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await SettingModel.findById(id).lean();
    if (!existing) {
      throw new NotFoundException('Setting');
    }
    await SettingModel.findByIdAndDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.SETTING,
      entityId: id,
      before: { key: existing.key, group: existing.group },
      req
    });
  },

  async assertUniqueKey(key: string, group: string): Promise<void> {
    const existing = await SettingModel.findOne({ key, group }).lean();
    if (existing) {
      throw new ConflictException(`A setting with key '${key}' already exists in group '${group}'`);
    }
  }
};
