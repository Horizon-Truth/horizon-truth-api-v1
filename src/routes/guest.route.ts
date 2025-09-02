// routes/guest.routes.ts
import { FastifyInstance } from 'fastify';
import { GuestController } from '../controllers/guest.controller';
import { GuestService } from '../services/guest.service';


export default async function guestRoutes(fastify: FastifyInstance) {
  const temporaryStorageService = fastify.temporaryStorage;
  
  const guestService = new GuestService(temporaryStorageService);
  const guestController = new GuestController(guestService);
  
  fastify.post('/guest/session', async (request, reply) => {
    return guestController.createSession(request, reply);
  });

  fastify.get('/guest/session/:sessionId/validate', async (request, reply) => {
    return guestController.validateSession(request, reply);
  });

  fastify.post('/guest/session/:sessionId/progress', async (request, reply) => {
    return guestController.updateProgress(request, reply);
  });

  fastify.get('/guest/session/:sessionId/progress', async (request, reply) => {
    return guestController.getProgress(request, reply);
  });

  fastify.delete('/guest/session/:sessionId', async (request, reply) => {
    return guestController.deleteSession(request, reply);
  });

  fastify.post('/guest/cleanup', async (request, reply) => {
    return guestController.cleanupSessions(request, reply);
  });
}