export { brandRouter } from '@modules/brands/brand.routes';
export { brandController } from '@modules/brands/brand.controller';
export { brandService } from '@modules/brands/brand.service';
export { BrandModel } from '@modules/brands/brand.model';
export { brandRepository, BrandRepository } from '@modules/brands/brand.repository';
export type { IBrand } from '@modules/brands/brand.model';
export type {
  CreateBrandInput,
  UpdateBrandInput,
  BrandIdParams,
  BrandQuery
} from '@modules/brands/brand.validation';
