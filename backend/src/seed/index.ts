import mongoose from 'mongoose';
import { env } from '@config/env';
import { Logger } from '@config/logger';
import { UserModel } from '@modules/users/user.model';
import { WarehouseModel } from '@modules/warehouses/warehouse.model';
import { CategoryModel } from '@modules/categories/category.model';
import { BrandModel } from '@modules/brands/brand.model';
import { SupplierModel } from '@modules/suppliers/supplier.model';
import { CustomerModel } from '@modules/customers/customer.model';
import { ProductModel } from '@modules/products/product.model';
import { InventoryModel } from '@modules/inventory/inventory.model';
import { passwordService } from '@shared/services/password.service';
import { generateSku, generateBarcode } from '@shared/utils/generators';
import { Role, WarehouseType, WarehouseStatus, UnitType } from '@shared/enums';

async function run(): Promise<void> {
  await mongoose.connect(env.mongo.uri);
  Logger.info('Connected to MongoDB, starting seed...');

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@smartwms.io';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';

  let admin = await UserModel.findOne({ email: adminEmail });
  if (!admin) {
    admin = await UserModel.create({
      name: 'System Administrator',
      email: adminEmail,
      password: await passwordService.hash(adminPassword),
      role: Role.ADMIN,
      isEmailVerified: true,
      isActive: true
    });
    Logger.info(`Created admin user: ${adminEmail}`);
  } else {
    Logger.info('Admin user already exists');
  }

  let defaultWarehouse = await WarehouseModel.findOne({ isDefault: true });
  if (!defaultWarehouse) {
    defaultWarehouse = await WarehouseModel.create({
      code: 'WH-MAIN',
      name: 'Main Distribution Centre',
      type: WarehouseType.DISTRIBUTION,
      status: WarehouseStatus.ACTIVE,
      address: { city: 'Mumbai', state: 'Maharashtra', country: 'India' },
      capacity: { total: 100000, used: 0, unit: 'CUBIC_METERS' },
      totalBins: 500,
      isDefault: true
    });
    Logger.info('Created default warehouse');
  }

  const seedCategories = [
    { name: 'Electronics', code: 'ELEC', description: 'Consumer electronics and accessories' },
    { name: 'Groceries', code: 'GROC', description: 'Packaged food and daily essentials' },
    { name: 'Apparel', code: 'APPR', description: 'Clothing and textiles' },
    { name: 'Pharmaceuticals', code: 'PHAR', description: 'Medicines and health products' }
  ];

  const categoryIds = new Map<string, string>();
  for (const cat of seedCategories) {
    let existing = await CategoryModel.findOne({ code: cat.code });
    if (!existing) {
      existing = await CategoryModel.create(cat);
      Logger.info(`Created category: ${cat.name}`);
    }
    categoryIds.set(cat.code, existing._id.toString());
  }

  const seedBrands = [
    { name: 'TechNova', code: 'TECH' },
    { name: 'FreshMart', code: 'FRESH' },
    { name: 'StyleWear', code: 'STYLE' }
  ];

  const brandIds = new Map<string, string>();
  for (const b of seedBrands) {
    let existing = await BrandModel.findOne({ code: b.code });
    if (!existing) {
      existing = await BrandModel.create(b);
      Logger.info(`Created brand: ${b.name}`);
    }
    brandIds.set(b.code, existing._id.toString());
  }

  let supplier = await SupplierModel.findOne({ companyName: 'Global Supply Co.' });
  if (!supplier) {
    supplier = await SupplierModel.create({
      companyName: 'Global Supply Co.',
      contactName: 'Rahul Mehta',
      email: 'sales@globalsupply.example.com',
      phone: '+91-9876543210',
      city: 'Mumbai',
      country: 'India'
    });
    Logger.info('Created supplier: Global Supply Co.');
  }

  let customer = await CustomerModel.findOne({ name: 'Retail Zone Pvt Ltd' });
  if (!customer) {
    customer = await CustomerModel.create({
      name: 'Retail Zone Pvt Ltd',
      company: 'Retail Zone Pvt Ltd',
      email: 'orders@retailzone.example.com',
      phone: '+91-9123456780',
      city: 'Delhi',
      country: 'India'
    });
    Logger.info('Created customer: Retail Zone Pvt Ltd');
  }

  const seedProducts: Array<{ name: string; category: string; brand: string; cost: number; price: number; qty: number; min: number }> = [
    { name: 'Wireless Earbuds Pro', category: 'ELEC', brand: 'TECH', cost: 950, price: 1499, qty: 250, min: 50 },
    { name: 'USB-C Charger 65W', category: 'ELEC', brand: 'TECH', cost: 420, price: 799, qty: 400, min: 80 },
    { name: 'Bluetooth Speaker Mini', category: 'ELEC', brand: 'TECH', cost: 720, price: 1199, qty: 150, min: 40 },
    { name: 'Basmati Rice 5kg', category: 'GROC', brand: 'FRESH', cost: 480, price: 699, qty: 600, min: 100 },
    { name: 'Sunflower Oil 1L', category: 'GROC', brand: 'FRESH', cost: 130, price: 189, qty: 900, min: 200 },
    { name: 'Instant Oats 1kg', category: 'GROC', brand: 'FRESH', cost: 95, price: 149, qty: 30, min: 60 },
    { name: 'Cotton T-Shirt Unisex', category: 'APPR', brand: 'STYLE', cost: 210, price: 499, qty: 350, min: 90 },
    { name: 'Denim Jacket', category: 'APPR', brand: 'STYLE', cost: 880, price: 1499, qty: 120, min: 25 },
    { name: 'Paracetamol 500mg (10 tabs)', category: 'PHAR', brand: 'TECH', cost: 12, price: 25, qty: 5000, min: 1000 },
    { name: 'Hand Sanitizer 250ml', category: 'PHAR', brand: 'FRESH', cost: 45, price: 99, qty: 12, min: 100 }
  ];

  let productsCreated = 0;
  let inventoryCreated = 0;
  for (const p of seedProducts) {
    let product = await ProductModel.findOne({ name: p.name });
    if (!product) {
      product = await ProductModel.create({
        name: p.name,
        sku: generateSku(),
        barcode: generateBarcode(),
        categoryId: categoryIds.get(p.category),
        brandId: brandIds.get(p.brand),
        supplierId: supplier._id,
        warehouseId: defaultWarehouse._id,
        unitType: UnitType.PIECE,
        cost: p.cost,
        price: p.price,
        isActive: true
      });
      productsCreated += 1;
    }

    const existingInventory = await InventoryModel.findOne({
      productId: product._id,
      warehouseId: defaultWarehouse._id
    });
    if (!existingInventory) {
      await InventoryModel.create({
        productId: product._id,
        warehouseId: defaultWarehouse._id,
        quantity: p.qty,
        reservedQuantity: 0,
        damagedQuantity: 0,
        minStock: p.min,
        maxStock: p.qty * 4,
        reorderPoint: p.min,
        isActive: true
      });
      inventoryCreated += 1;
    }
  }

  Logger.info(`Seed complete. Products created: ${productsCreated}, inventory records created: ${inventoryCreated}`);
  Logger.info('Admin credentials:');
  Logger.info(`  Email: ${adminEmail}`);
  Logger.info(`  Password: ${adminPassword}`);
  await mongoose.disconnect();
}

run()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    Logger.error('Seed failed', error);
    process.exit(1);
  });
