import { IsString, Length, ValidateIf } from 'class-validator';

export class UpdateUserDto {
  // Không gửi thì giữ nguyên; gửi null thì bị từ chối vì cột NOT NULL (quy ước 8).
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 100)
  name?: string;
}
