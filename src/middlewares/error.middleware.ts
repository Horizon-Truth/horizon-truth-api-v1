import { AppError, BadRequestError, ForbiddenError, NotFoundError } from "../config/errors";
import { ans } from "../config/constants";
import { FastifyReply, FastifyRequest } from "fastify";

export const errorMiddleware = (
  err: Error,
  req: FastifyRequest,
  reply: FastifyReply,
) => {

  if (err instanceof BadRequestError) {
    ans(reply, null, err.message, 400, false);
    return;
  }

  if (err instanceof ForbiddenError) {
    ans(reply, null, err.message, 403, false);
    return;
  }

  if (err instanceof NotFoundError) {
    ans(reply, null, err.message, 404, false);
    return;
  }

  if (err instanceof AppError) {
    ans(reply, null, err.message, err.statusCode, false);
    return;
  }

  console.error("Unhandled Error:", err);
  ans(reply, null, err.message || "An unexpected error occurred", 500, false);
};