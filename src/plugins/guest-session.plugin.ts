import z, { uuidv4 } from "zod/v4";
import guestUserService from "../services/guest-user.service";

// guest-session.plugin.ts
export async function ensureGuestSession(request: any, reply: any) {
    try {
        const guestSessionId = request.headers['x-guest-session'] ||
            request.cookies?.guestSessionId;

        if (!guestSessionId) {
            // Create new guest session
            const uuidSchema = z.string().uuid();

            const newSessionId = uuidv4();
            const validSessionId = uuidSchema.parse(newSessionId);

            const guestUser = await guestUserService.createGuestUser(validSessionId);
            // Set cookie or header for future requests
            reply.setCookie('guestSessionId', newSessionId, {
                maxAge: 24 * 60 * 60 * 1000, // 24 hours
                httpOnly: true,
                path: '/'
            });

            request.user = guestUser;
            request.isGuest = true;
            request.newGuestSession = newSessionId;
        } else {
            // Validate existing session
            const guestUser = await guestUserService.getGuestUserBySessionId(guestSessionId);

            if (!guestUser) {
                // Session expired or invalid, create new one
                const uuidSchema = z.string().uuid();

                const newSessionId = uuidv4();
                const validSessionId = uuidSchema.parse(newSessionId);

                const newGuestUser = await guestUserService.createGuestUser(validSessionId);

                reply.setCookie('guestSessionId', newSessionId, {
                    maxAge: 24 * 60 * 60 * 1000,
                    httpOnly: true,
                    path: '/'
                });

                request.user = newGuestUser;
                request.isGuest = true;
                request.newGuestSession = newSessionId;
            } else {
                request.user = guestUser;
                request.isGuest = true;
            }
        }
    } catch (error) {
        reply.status(500).send({
            success: false,
            message: 'Failed to create guest session'
        });
    }
}