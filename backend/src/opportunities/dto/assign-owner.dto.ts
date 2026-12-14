import { IsString, MinLength } from 'class-validator';

export class AssignOwnerDto {
  @IsString()
  @MinLength(1)
  ownerId: string;
}
