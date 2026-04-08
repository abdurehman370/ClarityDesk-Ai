import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('activities')
@UseGuards(AuthGuard)
export class ActivitiesController {
  constructor(private activitiesService: ActivitiesService) {}

  @Get()
  async list(@Req() req: any, @Query('limit') limit?: string) {
    return this.activitiesService.listForUser(req.user.id, limit ? parseInt(limit, 10) : 50);
  }
}
