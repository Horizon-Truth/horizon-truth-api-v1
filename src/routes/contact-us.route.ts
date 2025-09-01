import { FastifyInstance } from 'fastify';
import contactController from '../controllers/contact-us.controller';
import { authenticate } from '../plugins/auth.plugin';

export default async function contactRoutes(fastify: FastifyInstance) {
  // Public route - anyone can submit a contact form
  fastify.post('/contact',
    async (request, reply) => {
      return contactController.createContact(request, reply);
    });

  // Admin routes - require authentication
  fastify.get('/contact',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.getContacts(request, reply);
    });

  fastify.get('/contact/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.getContact(request, reply);
    });

  fastify.put('/contact/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.updateContact(request, reply);
    });

  fastify.delete('/contact/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.deleteContact(request, reply);
    });

  fastify.post('/contact/:id/notes',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.addNote(request, reply);
    });

  fastify.get('/contact/stats',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.getStats(request, reply);
    });

  fastify.post('/contact/:id/archive',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.archiveContact(request, reply);
    });

  fastify.post('/contact/bulk/status',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return contactController.bulkUpdateStatus(request, reply);
    });
}