import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { playbookDocument } from './playbook.data';

@Controller('playbook')
@UseGuards(JwtAuthGuard)
export class PlaybookController {
  @Get()
  get() {
    return playbookDocument();
  }
}
