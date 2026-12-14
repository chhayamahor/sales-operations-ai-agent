import { IsString, MaxLength, MinLength } from 'class-validator';

export class SaveDraftDto {
  @IsString()
  @MinLength(2)
  @MaxLength(4000)
  body: string;

  @IsString()
  @MinLength(2)
  @MaxLength(500)
  nextStep: string;
}
