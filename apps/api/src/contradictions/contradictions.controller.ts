import { Controller, Post, Param, UseGuards } from '@nestjs/common';
import { ContradictionsService } from './contradictions.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('workspaces/:workspaceId/contradictions')
@UseGuards(AuthGuard)
export class ContradictionsController {
  constructor(private contradictionsService: ContradictionsService) {}

  @Post('scan')
  async scan(@Param('workspaceId') workspaceId: string) {
    return this.contradictionsService.scanWorkspace(workspaceId);
  }
}
