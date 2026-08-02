import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { settingService } from '@modules/settings/setting.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type {
  UpdateSettingInput,
  UpsertSettingInput
} from '@modules/settings/setting.validation';

export const settingController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const group = req.query.group as string | undefined;
    const includeSecrets = req.query.includeSecrets === 'true';
    const items = await settingService.list({ group, includeSecrets });
    res.status(200).json(ApiResponse.success(items, 'Settings fetched successfully'));
  }),

  upsert: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const setting = await settingService.upsert(req.body as UpsertSettingInput, req.user, req);
    res.status(201).json(ApiResponse.success(setting, 'Setting saved successfully', 201));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const setting = await settingService.update(
      req.params.settingId,
      req.body as UpdateSettingInput,
      req.user,
      req
    );
    res.status(200).json(ApiResponse.success(setting, 'Setting updated successfully'));
  }),

  getByKey: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const setting = await settingService.getByKey(req.params.key);
    if (!setting) {
      res.status(200).json(ApiResponse.success(null, 'Setting not found'));
      return;
    }
    res.status(200).json(ApiResponse.success(setting, 'Setting fetched successfully'));
  }),

  getByGroup: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const items = await settingService.getByGroup(req.params.group);
    res.status(200).json(ApiResponse.success(items, 'Settings fetched successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await settingService.remove(req.params.settingId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Setting deleted successfully'));
  })
};

export default settingController;
