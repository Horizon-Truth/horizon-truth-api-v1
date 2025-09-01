// src/plugins/websocket.ts
import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import WebSocket from 'ws';
import { Appointment } from '../entities/appointment.entity';

export async function websocketPlugin(
  fastify: FastifyInstance,
  options: FastifyPluginOptions
) {
  const wss = new WebSocket.Server({ server: fastify.server });

  // Track connected clients
  const clients = new Map<string, WebSocket>();

  wss.on('connection', (ws, request) => {
    const clientId = request.headers['sec-websocket-key'] as string;
    clients.set(clientId, ws);

    ws.on('message', (message) => {
      // Handle incoming messages (e.g., subscriptions)
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'subscribe') {
          // Store subscription info
        }
      } catch (error) {
        fastify.log.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      clients.delete(clientId);
    });
  });

  // Decorate fastify with broadcast function
  fastify.decorate('broadcast', (event: string, data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ event, data }));
      }
    });
  });

  fastify.db.getRepository(Appointment).subscribe((entity) => {
    if (entity instanceof Appointment) {
      fastify.broadcast('appointmentUpdate', entity);
    }
  });
}