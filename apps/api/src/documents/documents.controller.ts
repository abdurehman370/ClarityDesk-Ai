import { Controller, Get, Param, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { diskStorage } from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { randomUUID } from 'crypto';
import { AuthGuard } from '../auth/auth.guard';
import { WorkspaceRoleGuard } from '../rbac/workspace-role.guard';
import { RequireWorkspaceRole } from '../rbac/workspace-role.decorator';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

@Controller('workspaces/:workspaceId/documents')
@UseGuards(AuthGuard, WorkspaceRoleGuard)
export class DocumentsController {
  constructor(private documentsService: DocumentsService) {}

  @Post()
  @RequireWorkspaceRole('ANALYST', 'ADMIN', 'OWNER')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
      const allowed = [
        'application/pdf',
        'text/plain',
        'text/csv',
      ];
      if (allowed.includes(file.mimetype)) return cb(null, true);
      return cb(new Error('Unsupported file type'), false);
    },
    storage: diskStorage({
      destination: (req, file, cb) => {
        const workspaceDir = path.join(UPLOAD_DIR, req.params.workspaceId);
        if (!fs.existsSync(workspaceDir)) fs.mkdirSync(workspaceDir, { recursive: true });
        cb(null, workspaceDir);
      },
      filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `${randomUUID()}${ext}`);
      }
    })
  }))
  async uploadFile(
    @Req() req: any,
    @Param('workspaceId') workspaceId: string,
    @UploadedFile() file: Express.Multer.File
  ) {
    return this.documentsService.uploadDocument(req.user.id, workspaceId, file);
  }

  @Get()
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async getDocuments(@Param('workspaceId') workspaceId: string) {
    return this.documentsService.getDocuments(workspaceId);
  }

  @Get(':documentId')
  @RequireWorkspaceRole('VIEWER', 'REVIEWER', 'ANALYST', 'ADMIN', 'OWNER')
  async getDocumentDetails(
    @Param('workspaceId') workspaceId: string,
    @Param('documentId') documentId: string
  ) {
    return this.documentsService.getDocumentDetails(workspaceId, documentId);
  }
}
