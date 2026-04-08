import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('organizations')
@UseGuards(AuthGuard)
export class OrganizationsController {
  constructor(private organizationsService: OrganizationsService) {}

  @Post()
  async createOrg(@Req() req: any, @Body() body: { name: string, slug: string }) {
    return this.organizationsService.create(req.user.id, body.name, body.slug);
  }

  @Get()
  async getMyOrgs(@Req() req: any) {
    return this.organizationsService.findByUserId(req.user.id);
  }
}
