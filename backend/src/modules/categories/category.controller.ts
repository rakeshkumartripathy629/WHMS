import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { categoryService } from '@modules/categories/category.service';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
  CategoryIdParams
} from '@modules/categories/category.validation';

export const categoryController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const category = await categoryService.create(
      req.body as CreateCategoryInput,
      req.user,
      req
    );
    res.status(201).json(ApiResponse.success(category, 'Category created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await categoryService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Categories fetched successfully',
          200,
          {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
            hasNextPage: result.hasNextPage,
            hasPreviousPage: result.hasPreviousPage
          }
        )
      );
  }),

  getTree: asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const tree = await categoryService.getTree();
    res.status(200).json(ApiResponse.success(tree, 'Category tree fetched successfully'));
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { categoryId } = req.params as CategoryIdParams;
    const category = await categoryService.getById(categoryId);
    res.status(200).json(ApiResponse.success(category, 'Category fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { categoryId } = req.params as CategoryIdParams;
    const category = await categoryService.update(
      categoryId,
      req.body as UpdateCategoryInput,
      req.user,
      req
    );
    res.status(200).json(ApiResponse.success(category, 'Category updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { categoryId } = req.params as CategoryIdParams;
    await categoryService.remove(categoryId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Category deleted successfully'));
  })
};

export default categoryController;