import { IsEmail, IsString, Length } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(1, 100)
  name: string;

  @IsString()
  @Length(8, 64)
  password: string;
}
