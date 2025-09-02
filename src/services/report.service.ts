import { Repository, Between, Like, In, FindOptionsWhere } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Report, ReportStatus, ReportCategory } from '../entities/report.entity';

import {
    NotFoundError,
    BadRequestError
} from '../config/errors';
import { GeminiService } from './gemini.service';
import { OpenAIService } from './openai.service';
import { DeepSeekService } from './deepseek.service';

export interface CreateReportData {
    url?: string;
    description: string;
    evidence?: string;
    categories: ReportCategory[];
    screenshotPaths?: string[];
    categoryId?: string;
    submittedById: string;
}

export interface UpdateReportData {
    status?: ReportStatus;
    reviewerNotes?: string;
    reviewedById?: string;
}

export interface ReportFilters {
    status?: ReportStatus;
    categories?: ReportCategory[];
    dateFrom?: Date;
    dateTo?: Date;
    search?: string;
    submittedById?: string;
    reviewedById?: string;
    page?: number;
    limit?: number;
}

export class ReportService {
    private reportRepository: Repository<Report>;
    private geminiService: DeepSeekService;

    constructor() {
        this.reportRepository = AppDataSource.getRepository(Report);
        this.geminiService = new DeepSeekService();
    }

    async createReport(reportData: CreateReportData): Promise<Report> {

        if (!reportData.categories || reportData.categories.length === 0) {
            throw new BadRequestError('At least one category is required');
        }

        if (reportData.description.length < 10) {
            throw new BadRequestError('Description must be at least 10 characters');
        }

        const report = this.reportRepository.create(reportData);
        const savedReport = await this.reportRepository.save(report);

        // if (this.shouldTriggerAIAnalysis(reportData)) {
        await this.triggerAIAnalysis(savedReport.id);
        // }

        return savedReport;
    }

    async getReportById(id: string): Promise<Report> {
        const report = await this.reportRepository.findOne({
            where: { id },
            relations: ['submittedBy', 'reviewedBy'],
        });

        if (!report) {
            throw new NotFoundError('Report not found');
        }

        return report;
    }

    async updateReport(
        id: string,
        updateData: UpdateReportData,
        userId: string
    ): Promise<Report> {
        const report = await this.getReportById(id);

        if (updateData.status && updateData.status !== report.status) {
            updateData.reviewedById = userId;
        }

        Object.assign(report, updateData);
        return await this.reportRepository.save(report);
    }

    async deleteReport(id: string): Promise<void> {
        const result = await this.reportRepository.delete(id);

        if (result.affected === 0) {
            throw new NotFoundError('Report not found');
        }
    }

    async getReports(filters: ReportFilters = {}): Promise<{
        reports: Report[];
        total: number;
        page: number;
        totalPages: number;
    }> {
        const {
            status,
            categories,
            dateFrom,
            dateTo,
            search,
            reviewedById,
            page = 1,
            limit = 20,
        } = filters;

        const skip = (page - 1) * limit;
        const where: FindOptionsWhere<Report> = {};

        if (status) where.status = status;
        if (categories && categories.length > 0) {
            where.categories = In(categories);
        }

        if (reviewedById) where.reviewedById = reviewedById;

        if (dateFrom || dateTo) {
            where.createdAt = Between(
                dateFrom || new Date(0),
                dateTo || new Date()
            );
        }

        if (search) {
            where.description = Like(`%${search}%`);
            // For OR condition with evidence, we need to use query builder
        }

        // Use query builder for more complex searches
        let query = this.reportRepository
            .createQueryBuilder('report')
            // .leftJoinAndSelect('report.submittedBy', 'submittedBy')
            .leftJoinAndSelect('report.reviewedBy', 'reviewedBy')
            .where(where);

        // Add search across multiple fields if search term provided
        if (search) {
            query = query.andWhere(
                '(report.description LIKE :search OR report.evidence LIKE :search OR report.reviewerNotes LIKE :search)',
                { search: `%${search}%` }
            );
        }

        // Get results with pagination
        const [reports, total] = await query
            .orderBy('report.createdAt', 'DESC')
            .skip(skip)
            .take(limit)
            .getManyAndCount();

        return {
            reports,
            total,
            page,
            totalPages: Math.ceil(total / limit),
        };
    }

    async getReportsByUser(userId: string, filters: Omit<ReportFilters, 'submittedById'> = {}): Promise<{
        reports: Report[];
        total: number;
        page: number;
        totalPages: number;
    }> {
        return this.getReports({
            ...filters,
            submittedById: userId,
        });
    }

    async getReportStats(): Promise<{
        total: number;
        byStatus: Record<ReportStatus, number>;
        byCategory: Record<ReportCategory, number>;
    }> {
        const total = await this.reportRepository.count();

        // Count by status
        const statusCounts = await this.reportRepository
            .createQueryBuilder('report')
            .select('report.status', 'status')
            .addSelect('COUNT(report.id)', 'count')
            .groupBy('report.status')
            .getRawMany();

        const byStatus = {} as Record<ReportStatus, number>;
        statusCounts.forEach((item) => {
            byStatus[item.status as ReportStatus] = parseInt(item.count, 10);
        });

        // Count by category (more complex due to array field)
        const categoryCounts = await this.reportRepository
            .createQueryBuilder('report')
            .select('unnest(report.categories)', 'category')
            .addSelect('COUNT(DISTINCT report.id)', 'count')
            .groupBy('category')
            .getRawMany();

        const byCategory = {} as Record<ReportCategory, number>;
        categoryCounts.forEach((item) => {
            byCategory[item.category as ReportCategory] = parseInt(item.count, 10);
        });

        return {
            total,
            byStatus,
            byCategory,
        };
    }

    async bulkUpdateStatus(
        ids: string[],
        status: ReportStatus,
        userId: string,
        notes?: string
    ): Promise<{ updatedCount: number }> {
        const result = await this.reportRepository
            .createQueryBuilder()
            .update(Report)
            .set({
                status,
                reviewedById: userId,
                reviewedAt: new Date(),
                reviewerNotes: notes,
            })
            .whereInIds(ids)
            .execute();

        return { updatedCount: result.affected || 0 };
    }

    private shouldTriggerAIAnalysis(reportData: CreateReportData): boolean {
        const highPriorityCategories = [
            ReportCategory.FALSE_INFORMATION,
            ReportCategory.HARMFUL_ADVICE,
            ReportCategory.MANIPULATED_MEDIA
        ];

        return reportData.categories.some(cat =>
            highPriorityCategories.includes(cat as ReportCategory)
        );
    }

    async triggerAIAnalysis(reportId: string): Promise<void> {
        const report = await this.reportRepository.findOne({
            where: { id: reportId }
        });

        if (!report) {
            throw new Error('Report not found');
        }

        // Update status to indicate AI analysis in progress
        await this.reportRepository.update(reportId, {
            status: ReportStatus.AI_ANALYZING
        });

        try {
            const analysis = await this.geminiService.analyzeReport({
                description: report.description,
                evidence: report.evidence,
                categories: report.categories,
                url: report.url
            });

            // Save AI analysis results
            await this.reportRepository.update(reportId, {
                status: ReportStatus.AI_REVIEWED,
                aiAnalysis: analysis,
                aiAnalysisRaw: analysis.rawResponse,
                aiAnalyzedAt: new Date(),
                aiAnalysisEnabled: true
            });

        } catch (error) {
            // If AI analysis fails, revert to under_review status
            await this.reportRepository.update(reportId, {
                status: ReportStatus.UNDER_REVIEW,
                aiAnalysisEnabled: false
            });
            console.error('AI analysis failed for report:', reportId, error);
        }
    }

    async getReportWithAnalysis(reportId: string): Promise<Report> {
        const report = await this.reportRepository.findOne({
            where: { id: reportId },
            relations: ['reviewedBy', 'category']
        });

        if (!report) {
            throw new Error('Report not found');
        }

        return report;
    }
}

// Export singleton instance
export default new ReportService();