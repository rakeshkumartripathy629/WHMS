import { Router } from 'express';
import { categoryController } from '@modules/categories/category.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamsSchema,
  categoryQuerySchema
} from '@modules/categories/category.validation';

export const categoryRouter: Router = Router();

categoryRouter.use(authenticate);

/**
 * @swagger
 * /categories/tree:
 *   get:
 *     summary: Get hierarchical category tree
 *     tags: [Categories]
 *     responses:
 *       200:
 *         description: Category tree
 */
categoryRouter.get('/tree', categoryController.getTree);

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: List categories with pagination, search and filters
 *     tags: [Categories]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: parentId
 *         schema: { type: string }
 *       - in: query
 *         name: isActive
 *         schema: { type: boolean }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, default: createdAt }
 *       - in: query
 *         name: sortOrder
 *         schema: { type: string, enum: [asc, desc], default: desc }
 *     responses:
 *       200:
 *         description: Paginated list of categories
 */
categoryRouter.get('/', paginate, validate({ query: categoryQuerySchema }), categoryController.list);

/**
 * @swagger
 * /categories:
 *   post:
 *     summary: Create a new category
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, code]
 *             properties:
 *               name: { type: string }
 *               code: { type: string }
 *               description: { type: string }
 *               parentId: { type: string }
 *               isActive: { type: boolean }
 *               sortOrder: { type: integer }
 *               imageUrl: { type: string, format: uri }
 *     responses:
 *       201:
 *         description: Category created
 *       409:
 *         description: Category with this name or code already exists
 */
categoryRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createCategorySchema }),
  categoryController.create
);

/**
 * @swagger
 * /categories/{categoryId}:
 *   get:
 *     summary: Get a single category by id
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Category details
 *       404:
 *         description: Category not found
 */
categoryRouter.get(
  '/:categoryId',
  validate({ params: categoryIdParamsSchema }),
  categoryController.getById
);

/**
 * @swagger
 * /categories/{categoryId}:
 *   patch:
 *     summary: Update a category
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               code: { type: string }
 *               description: { type: string }
 *               parentId: { type: string }
 *               isActive: { type: boolean }
 *               sortOrder: { type: integer }
 *               imageUrl: { type: string, format: uri }
 *     responses:
 *       200:
 *         description: Category updated
 *       404:
 *         description: Category not found
 *       409:
 *         description: Category with this name or code already exists
 */
categoryRouter.patch(
  '/:categoryId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: categoryIdParamsSchema, body: updateCategorySchema }),
  categoryController.update
);

/**
 * @swagger
 * /categories/{categoryId}:
 *   delete:
 *     summary: Soft-delete a category
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Category deleted
 *       404:
 *         description: Category not found
 *       409:
 *         description: Category has subcategories
 */
categoryRouter.delete(
  '/:categoryId',
  authorize(ROLES.ADMIN),
  validate({ params: categoryIdParamsSchema }),
  categoryController.remove
);

export default categoryRouter;