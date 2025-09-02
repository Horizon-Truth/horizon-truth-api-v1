import { FastifyInstance } from 'fastify';
import { authenticate } from '../plugins/auth.plugin';
import reportController from '../controllers/report-controller';

export default async function reportRoutes(fastify: FastifyInstance) {
  // Report Routes
  fastify.post('/reports',
    async (request, reply) => {
      return reportController.createReport(request, reply);
    });

  fastify.post('/reports/:id',
        async (request, reply) => {
      return reportController.triggerAIAnalysis(request, reply);
    });

  fastify.get('/reports',
    // { preValidation: [authenticate] },
    async (request, reply) => {
      return reportController.getReports(request, reply);
    });

  fastify.get('/reports/:id',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return reportController.getReport(request, reply);
    });

  fastify.put('/reports/:id',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return reportController.updateReport(request, reply);
    });

  fastify.delete('/reports/:id',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return reportController.deleteReport(request, reply);
    });

  fastify.get('/reports/user/:userId',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return reportController.getUserReports(request, reply);
    });

  fastify.get('/reports/stats',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return reportController.getReportStats(request, reply);
    });

  fastify.post('/reports/bulk-update',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return reportController.bulkUpdateReports(request, reply);
    });
}