// routes/guest.routes.ts
import { FastifyInstance } from 'fastify';
import { GuestController } from '../controllers/guest.controller';
import { GuestService } from '../services/guest.service';
import { TemporaryStorageService } from '../services/temporary-storage.service';

export default async function guestRoutes(fastify: FastifyInstance) {
  // Get the temporary storage service from Fastify instance
  const temporaryStorageService = fastify.temporaryStorage;
  
  // Initialize services with proper dependencies
  const guestService = new GuestService(temporaryStorageService);
  const guestController = new GuestController(guestService);
  
  // Create guest session
  fastify.post('/guest/session', async (request, reply) => {
    return guestController.createSession(request, reply);
  });

  // Validate guest session
  fastify.get('/guest/session/:sessionId/validate', async (request, reply) => {
    return guestController.validateSession(request, reply);
  });

  // Update guest progress
  fastify.post('/guest/session/:sessionId/progress', async (request, reply) => {
    return guestController.updateProgress(request, reply);
  });

  // Get guest progress
  fastify.get('/guest/session/:sessionId/progress', async (request, reply) => {
    return guestController.getProgress(request, reply);
  });

  // Delete guest session
  fastify.delete('/guest/session/:sessionId', async (request, reply) => {
    return guestController.deleteSession(request, reply);
  });

  // Cleanup expired sessions (admin endpoint)
  fastify.post('/guest/cleanup', async (request, reply) => {
    return guestController.cleanupSessions(request, reply);
  });
}