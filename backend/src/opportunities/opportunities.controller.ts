import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/jwt.strategy';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AssignOwnerDto } from './dto/assign-owner.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { ProposeFollowUpDto } from './dto/propose-follow-up.dto';
import { SaveDraftDto } from './dto/save-draft.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { OpportunitiesService } from './opportunities.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class OpportunitiesController {
  constructor(private readonly opportunities: OpportunitiesService) {}

  @Get('opportunities')
  list(@Query('queue') queue = 'overdue') {
    return this.opportunities.list(queue);
  }

  @Post('opportunities')
  create(@CurrentUser() user: AuthUser, @Body() input: CreateOpportunityDto) {
    return this.opportunities.create(user.id, input);
  }

  @Get('opportunities/:id')
  get(@Param('id') id: string) {
    return this.opportunities.get(id);
  }

  @Patch('opportunities/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() input: UpdateOpportunityDto,
  ) {
    return this.opportunities.update(user.id, id, input);
  }

  @Post('opportunities/:id/assign')
  assign(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() input: AssignOwnerDto,
  ) {
    return this.opportunities.assign(user.id, id, input);
  }

  @Post('opportunities/:id/notes')
  addNote(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() input: CreateNoteDto,
  ) {
    return this.opportunities.addNote(user.id, id, input);
  }

  @Post('opportunities/:id/drafts')
  saveDraft(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() input: SaveDraftDto,
  ) {
    return this.opportunities.saveDraft(user.id, id, input);
  }

  @Post('opportunities/:id/follow-up-changes')
  propose(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() input: ProposeFollowUpDto,
  ) {
    return this.opportunities.proposeFollowUp(user.id, id, input);
  }

  @Post('follow-up-changes/:id/approve')
  approve(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.opportunities.approveFollowUp(user.id, id);
  }

  @Post('follow-up-changes/:id/reject')
  reject(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.opportunities.rejectFollowUp(user.id, id);
  }
}
