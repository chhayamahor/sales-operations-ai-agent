import { IsISO8601 } from 'class-validator';

export class ProposeFollowUpDto {
  @IsISO8601()
  proposedDate: string;
}
