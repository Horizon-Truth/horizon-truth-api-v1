import { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/data-source';
import { User, UserRole } from '../entities/user.entity';
import { NotFoundError } from '../config/errors';

interface DecodedToken {
  id: string;
  email?: string;
  phone: string;
  fullName: string;
  roles: UserRole;
  role: UserRole;
  isVerified: boolean;
  accountStatus: string;
  hospitalId?: string;
  patient?: {
    id?: string;
    insuranceProvider?: string;
    insurancePolicyNumber?: string;
    isVerified: boolean;
  };
  physician?: {
    id?: string;
    specialty: string;
  };
}

const authPlugin: FastifyPluginAsync = async (fastify, options) => {
  const jwt_secret = process.env.JWT_SECRET as string;

  fastify.decorateRequest('user', undefined);

  fastify.addHook('preHandler', async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.split(' ')[1];

      if (!token) {
        return reply.status(401).send({ message: 'Authentication required' });
      }

      const decoded = jwt.verify(token, jwt_secret) as DecodedToken;
      req.user = await getUser(decoded.id);

      if (!req.user) {
        return reply.status(401).send({ message: 'User not found' });
      }

      // Check account status
      if (req.user.accountStatus !== 'active') {
        return reply.status(403).send({
          message: `Account is ${req.user.accountStatus}`
        });
      }
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        return reply.status(401).send({ message: 'Token expired' });
      }
      if (error instanceof jwt.JsonWebTokenError) {
        return reply.status(401).send({ message: 'Invalid token' });
      }
      return reply.status(401).send({
        message: error instanceof Error ? error.message : 'Authentication failed',
      });
    }
  });
};

export const authenticate = async (req: FastifyRequest, reply: FastifyReply) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];

    const guestSessionId = req.headers['x-guest-session'] ||
      req.cookies?.guestSessionId;

    if (!token) {
      return reply.status(401).send({ message: 'Authentication required' });
    }

    const jwt_secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, jwt_secret) as DecodedToken;

    req.user = await getUser(decoded.id);

    if (!req.user) {
      return reply.status(401).send({ message: 'User not found' });
    }
  } catch (error: any) {
    if (error instanceof jwt.TokenExpiredError) {
      return reply.status(401).send({ message: 'Token expired' });
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return reply.status(401).send({ message: 'Invalid token' });
    }
    return reply.status(401).send({
      message: error instanceof Error ? error.message : 'Authentication failed',
    });
  }
};

export const getUser = async (id: string): Promise<DecodedToken> => {
  const userRepository = AppDataSource.getRepository(User);
  const user = await userRepository.findOne({
    where: { id },
    relations: ['patient', 'physician', 'physician.hospital'],
  });
  if (!user) {
    throw new NotFoundError('User not found');
  }

  return {
    id: user.id,
    email: user.email,
    phone: user.phone ?? '',
    fullName: user.fullName ?? '',
    roles: user.role,
    role: user.role,
    isVerified: user.isVerified,
    accountStatus: user.accountStatus
  };
};

export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      if (!req.user) {
        return reply.status(401).send({ message: 'Authentication required' });
      }
      if (!allowedRoles.includes(req.user.role)) {
        return reply.status(403).send({
          message: `Access forbidden. Required roles: ${allowedRoles.join(', ')}`
        });
      }
    } catch (error) {
      return reply.status(500).send({
        message: error instanceof Error ? error.message : 'Authorization failed',
      });
    }
  };
};


export default authPlugin;