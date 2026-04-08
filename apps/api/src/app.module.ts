import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { MembershipsModule } from './memberships/memberships.module';
import { DocumentsModule } from './documents/documents.module';
import { ActivitiesModule } from './activities/activities.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { ExtractionModule } from './extraction/extraction.module';
import { EmbeddingsModule } from './embeddings/embeddings.module';
import { SearchModule } from './search/search.module';
import { ComparisonsModule } from './comparisons/comparisons.module';
import { ContradictionsModule } from './contradictions/contradictions.module';
import { MemosModule } from './memos/memos.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { TasksModule } from './tasks/tasks.module';
import { DraftsModule } from './drafts/drafts.module';
import { RbacModule } from './rbac/rbac.module';
import { DecisionsModule } from './decisions/decisions.module';
import { StatusModule } from './status/status.module';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
      },
    }),
    PrismaModule, 
    HealthModule, 
    AuthModule, 
    UsersModule, 
    OrganizationsModule, 
    WorkspacesModule, 
    MembershipsModule, 
    DocumentsModule, 
    ActivitiesModule, 
    IngestionModule, 
    ExtractionModule, 
    EmbeddingsModule, 
    SearchModule, 
    ComparisonsModule, 
    ContradictionsModule, 
    MemosModule, 
    DashboardModule,
    TasksModule,
    DraftsModule,
    RbacModule,
    DecisionsModule,
    StatusModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
