import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { BusinessException } from '../common/business.exception';
import { ErrorCode } from '../common/error-codes';
import { MailService } from '../mail/mail.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserEntity } from './user.entity';

const BCRYPT_ROUNDS = 10;
const PG_UNIQUE_VIOLATION = '23505';

export interface UserResponse {
  id: string;
  email: string;
  name: string;
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly dataSource: DataSource,
    private readonly mail: MailService,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponse> {
    const password = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    let saved: UserEntity;
    try {
      saved = await this.dataSource.transaction(async (manager) => {
        const user = await manager.save(manager.create(UserEntity, { email: dto.email, name: dto.name, password }));
        await manager.insert('audit_logs', { action: 'user.create', target_id: user.id });
        return user;
      });
    } catch (err) {
      if (err instanceof QueryFailedError && (err as QueryFailedError & { code?: string }).code === PG_UNIQUE_VIOLATION) {
        throw new BusinessException(ErrorCode.EMAIL_EXISTS, HttpStatus.CONFLICT, { field: 'email' });
      }
      throw err;
    }
    // Side effect sau commit (quy ước 6); lỗi gửi mail không làm hỏng việc tạo user.
    await this.mail.sendWelcome(saved.email).catch((err) => this.logger.warn(`send welcome mail failed: ${err}`));
    return this.toUserResponse(saved);
  }

  async findOne(id: string): Promise<UserResponse> {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new BusinessException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND);
    return this.toUserResponse(user);
  }

  async listWithOrderCount(): Promise<(UserResponse & { orderCount: number })[]> {
    const rows = await this.users
      .createQueryBuilder('u')
      .select(['u.id AS id', 'u.email AS email', 'u.name AS name'])
      .addSelect('COUNT(o.id)::int', 'orderCount')
      .leftJoin('orders', 'o', 'o.user_id = u.id')
      .groupBy('u.id')
      .orderBy('u.email', 'ASC')
      .getRawMany<UserResponse & { orderCount: number }>();
    return rows;
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserResponse> {
    const result = await this.users.update(id, { name: dto.name });
    if (!result.affected) throw new BusinessException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND);
    return this.findOne(id);
  }

  private toUserResponse(user: UserEntity): UserResponse {
    return { id: user.id, email: user.email, name: user.name };
  }
}
