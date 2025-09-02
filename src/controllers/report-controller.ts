import { FastifyRequest, FastifyReply } from 'fastify';
import { ans } from '../config/constants';
import reportService from '../services/report.service';
import { ReportCategory, ReportStatus } from '../entities/report.entity';
import { BadRequestError } from '../config/errors';
import * as fs from 'fs';

class ReportController {
    async createReport(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            if (!request.isMultipart()) {
                throw new BadRequestError('Request must be multipart/form-data');
            }

            const parts = request.parts();
            const body: any = {};
            const files: any[] = [];

            for await (const part of parts) {
                if (part.type === 'file') {
                    files.push(part);
                } else {
                    body[part.fieldname] = part.value;
                }
            }

            // Parse categories if it's a string
            if (typeof body.categories === 'string') {
                try {
                    body.categories = JSON.parse(body.categories);
                } catch {
                    body.categories = [body.categories];
                }
            }

            // Handle file uploads (save to disk, cloud storage, etc.)
            const screenshotPaths: string[] = [];

            for (const file of files) {
                const filename = `${Date.now()}-${file.filename}`;
                const filePath = `./uploads/${filename}`;

                const writeStream = fs.createWriteStream(filePath);
                file.file.pipe(writeStream);

                screenshotPaths.push(filePath);
            }

            const reportData = {
                url: body.url,
                description: body.description,
                evidence: body.evidence,
                categories: body.categories,
                categoryId: body.categoryId,
                screenshotPaths,
                submittedById: body.submittedById // Make sure this is set from authentication
            };

            const report = await reportService.createReport(reportData);
            ans(reply, report, 'Report created successfully', 201);
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

      async getReportAnalysis(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const report = await reportService.getReportWithAnalysis(id);
      
      ans(reply, {
        report,
        aiAnalysis: report.aiAnalysis,
        hasAiAnalysis: !!report.aiAnalysis
      }, 'Report analysis retrieved', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async triggerAIAnalysis(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      await reportService.triggerAIAnalysis(id);
      
      ans(reply, null, 'AI analysis triggered successfully', 202);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

    async getReport(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const { id } = request.params as {
                id: string
            };
            const report = await reportService.getReportById(id);
            ans(reply, report, 'Report retrieved successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async getReports(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const query = request.query as {
                status?: ReportStatus;
                categories?: string[];
                dateFrom?: string;
                dateTo?: string;
                search?: string;
                // submittedById?: string;
                reviewedById?: string;
                page?: number;
                limit?: number;
            };

            // Parse date strings to Date objects
            const filters = {
                ...query,
                dateFrom: query.dateFrom ? new Date(query.dateFrom) : undefined,
                dateTo: query.dateTo ? new Date(query.dateTo) : undefined,
                categories: query.categories ? query.categories as any[] : undefined
            };

            const reports = await reportService.getReports(filters);
            ans(reply, reports, 'Reports retrieved successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async updateReport(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const { id } = request.params as {
                id: string
            };
            const userId = (request as any).user?.id;
            const body = request.body as {
                status?: ReportStatus;
                reviewerNotes?: string;
            };
            const report = await reportService.updateReport(id, body, userId);
            ans(reply, report, 'Report updated successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async deleteReport(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const { id } = request.params as {
                id: string
            };
            await reportService.deleteReport(id);
            ans(reply, null, 'Report deleted successfully', 204);
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async getUserReports(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const { userId } = request.params as {
                userId: string
            };

            const query = request.query as {
                status?: ReportStatus;
                categories?: string[];
                dateFrom?: string;
                dateTo?: string;
                search?: string;
                page?: number;
                limit?: number;
            };

            // Parse date strings to Date objects
            const filters = {
                ...query,
                dateFrom: query.dateFrom ? new Date(query.dateFrom) : undefined,
                dateTo: query.dateTo ? new Date(query.dateTo) : undefined,
                categories: query.categories ? query.categories as any[] : undefined
            };

            const reports = await reportService.getReportsByUser(userId, filters);
            ans(reply, reports, 'User reports retrieved successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async getReportStats(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const stats = await reportService.getReportStats();
            ans(reply, stats, 'Report statistics retrieved successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async bulkUpdateReports(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const userId = (request as any).user?.id;
            const body = request.body as {
                ids: string[];
                status: string;
                notes?: string;
            };
            const result = await reportService.bulkUpdateStatus(
                body.ids,
                body.status as ReportStatus,
                userId,
                body.notes
            );
            ans(reply, result, 'Reports updated successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }
}

export default new ReportController();