import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { StatusService } from './status.service';

@Controller('status')
@UseGuards(AuthGuard)
export class StatusController {
  constructor(private status: StatusService) {}

  @Get()
  async get() {
    return this.status.getStatus();
  }
}

