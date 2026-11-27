import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, Repository } from 'typeorm';
import { BusinessException } from '../common/business.exception';
import { ErrorCode } from '../common/error-codes';
import { MailService } from '../mail/mail.service';
import { OrderEntity } from '../orders/order.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserEntity } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(OrderEntity) private readonly orders: Repository<OrderEntity>,
    private readonly dataSource: DataSource,
    private readonly mail: MailService,
  ) {}

  async create(dto: CreateUserDto) {
    const exists = await this.users.findOne({ where: { email: dto.email } });
    if (exists) throw new BusinessException(ErrorCode.EMAIL_EXISTS, HttpStatus.CONFLICT, { field: 'email' });

    return this.dataSource.transaction(async (manager) => {
      const user = manager.create(UserEntity, { ...dto, password: await bcrypt.hash(dto.password, 10) });
      const saved = await manager.save(user);
      await this.mail.sendWelcome(saved.email);
      await manager.insert('audit_logs', { action: 'user.create', target_id: saved.id });
      return saved;
    });
  }

  async findOne(id: string) {
    const user = await this.users.findOne({ where: { id }, select: ['id', 'email', 'name', 'password'] });
    if (!user) throw new BusinessException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND);
    return user;
  }

  async listWithOrderCount() {
    const users = await this.users.find();
    const result = [];
    for (const user of users) {
      const orderCount = await this.orders.count({ where: { userId: user.id } });
      result.push({ id: user.id, email: user.email, name: user.name, orderCount });
    }
    return result;
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);
    await this.users.update(id, dto);
    return this.findOne(id);
  }
}
