import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../common/business.exception';
import { ErrorCode } from '../common/error-codes';
import { OrderEntity } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(@InjectRepository(OrderEntity) private readonly orders: Repository<OrderEntity>) {}

  listMine(userId: string) {
    return this.orders.find({ where: { userId }, order: { id: 'DESC' } });
  }

  async findMine(userId: string, id: string) {
    const order = await this.orders.findOne({ where: { id, userId } });
    if (!order) throw new BusinessException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND);
    return order;
  }

  async findById(id: string) {
    const order = await this.orders.findOne({ where: { id } });
    if (!order) throw new BusinessException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND);
    return order;
  }
}
