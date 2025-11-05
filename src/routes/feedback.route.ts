import { FastifyInstance } from 'fastify';
import feedbackController from '../controllers/feedback.controller';
import { authenticate } from '../plugins/auth.plugin';

export default async function feedbackRoutes(fastify: FastifyInstance) {
    // Public route - anyone can submit feedback
    fastify.post('/feedback',
        async (request, reply) => {
            return feedbackController.createFeedback(request, reply);
        });

    // Admin routes - require authentication
    fastify.get('/feedback',
        async (request: any, reply) => {
            return feedbackController.getFeedbacks(request, reply); 
        });

    fastify.get('/feedback/:id',
        async (request: any, reply) => {
            return feedbackController.getFeedback(request, reply);
        });

    fastify.put('/feedback/:id',
        {
            preValidation: [authenticate]
        },
        async (request: any, reply) => {
            return feedbackController.updateFeedback(request, reply);
        });

    fastify.delete('/feedback/:id',
        { preValidation: [authenticate] },
        async (request: any, reply) => {
            return feedbackController.deleteFeedback(request, reply);
        });

    fastify.post('/feedback/:id/notes',
        {
            preValidation: [authenticate]
        },
        async (request: any, reply) => {
            return feedbackController.addNote(request, reply);
        });

    fastify.get('/feedback/stats',
        async (request: any, reply) => {
            return feedbackController.getStats(request, reply);
        });

    fastify.post('/feedback/:id/archive',
        { preValidation: [authenticate] },
        async (request: any, reply) => {
            return feedbackController.archiveFeedback(request, reply);
        });

    fastify.post('/feedback/bulk/status',
        {
            preValidation: [authenticate]
        },
        async (request: any, reply) => {
            return feedbackController.bulkUpdateStatus(request, reply);
        });
}