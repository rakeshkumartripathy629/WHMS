import swaggerJsdoc from 'swagger-jsdoc';
import { env } from '@config/env';
import { ALL_ROLES } from '@shared/constants/roles';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: `${env.appName} API`,
      version: '1.0.0',
      description: 'Enterprise-grade Smart Warehouse Management System REST API',
      contact: { name: 'SmartWMS Engineering' },
      license: { name: 'Proprietary' }
    },
    servers: [
      {
        url: `${env.appUrl}${env.apiPrefix}/${env.apiVersion}`,
        description: 'API Server'
      }
    ],
    tags: [
      { name: 'Health', description: 'Health and readiness checks' },
      { name: 'Auth', description: 'Authentication and session management' },
      { name: 'Users', description: 'User management and RBAC' },
      { name: 'Warehouses', description: 'Warehouse management' },
      { name: 'Products', description: 'Product catalog' },
      { name: 'Categories', description: 'Product categories' },
      { name: 'Brands', description: 'Product brands' },
      { name: 'Suppliers', description: 'Supplier management' },
      { name: 'Customers', description: 'Customer management' },
      { name: 'Inventory', description: 'Inventory, batches, and stock' },
      { name: 'Purchase Orders', description: 'Purchase order management' },
      { name: 'Sales Orders', description: 'Sales order management' },
      { name: 'Reservations', description: 'Stock reservations' },
      { name: 'Transfers', description: 'Inventory transfers' },
      { name: 'Adjustments', description: 'Inventory adjustments' },
      { name: 'Damages', description: 'Damage management' },
      { name: 'Returns', description: 'Return management' },
      { name: 'Audit Logs', description: 'Audit trail' },
      { name: 'Notifications', description: 'User notifications' },
      { name: 'Dashboard', description: 'Dashboard analytics' },
      { name: 'Reports', description: 'Reports and exports' },
      { name: 'Uploads', description: 'File uploads' },
      { name: 'Settings', description: 'System settings' },
      { name: 'Barcode', description: 'Barcode and QR generation' }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Access token obtained from POST /auth/login'
        }
      },
      schemas: {
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', enum: [false] },
            statusCode: { type: 'number' },
            message: { type: 'string' },
            code: { type: 'string' },
            details: { type: 'object' },
            path: { type: 'string' },
            method: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' }
          }
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            page: { type: 'number' },
            limit: { type: 'number' },
            total: { type: 'number' },
            totalPages: { type: 'number' },
            hasNextPage: { type: 'boolean' },
            hasPreviousPage: { type: 'boolean' }
          }
        },
        Role: {
          type: 'string',
          enum: ALL_ROLES
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: [
    './src/modules/**/*.routes.ts',
    './src/modules/**/*.swagger.ts',
    './src/modules/health/health.swagger.ts'
  ]
};

export const swaggerSpec = swaggerJsdoc(options);
