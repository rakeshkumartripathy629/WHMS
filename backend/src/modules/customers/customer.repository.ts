import { BaseRepository } from '@core/interfaces';
import { CustomerModel, type ICustomer } from '@modules/customers/customer.model';
import type { FilterQuery } from 'mongoose';

export class CustomerRepository extends BaseRepository<ICustomer> {
  constructor() {
    super(CustomerModel);
  }

  async findByEmail(email: string): Promise<ICustomer | null> {
    return CustomerModel.findOne({
      email: email.toLowerCase(),
      deletedAt: null
    }) as unknown as Promise<ICustomer | null>;
  }

  async findByIdActive(id: string): Promise<ICustomer | null> {
    return CustomerModel.findOne({
      _id: id,
      deletedAt: null
    }) as unknown as Promise<ICustomer | null>;
  }

  async softDelete(id: string): Promise<ICustomer | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<ICustomer>): Promise<number> {
    return CustomerModel.countDocuments(filter);
  }
}

export const customerRepository = new CustomerRepository();
