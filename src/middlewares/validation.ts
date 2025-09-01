
import { FastifyReply, FastifyRequest } from "fastify";
import { ZodSchema } from "zod";
import { ans } from "../config/constants";

export const validateMiddleware = (schema: ZodSchema) => {
    return (req: FastifyRequest, reply: FastifyReply, done: () => void) => { // Add `done`

        const result = schema.safeParse(req.body);
        if (!result.success) {
            const firstError = result.error?.errors[0];
            const field = firstError?.path?.join('.') || 'field';
            const message = firstError?.message || 'Invalid input';
            const formattedError = `${field}: ${message}`;

            ans(reply, null, formattedError, 400, false);
            return; // Ends here
        }
        done(); 
    };
};