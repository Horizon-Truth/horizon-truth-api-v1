import { FastifyRequest, FastifyReply } from 'fastify';
import userService from '../services/user.service';
import { UserRole } from '../entities/user.entity';
import { CreateUserSchema, UpdateUserSchema } from '../config/schemas/user.schema';
import { ans } from '../config/constants';

class UserController {
  async register(request: FastifyRequest<{ Body: typeof CreateUserSchema._type }>, reply: FastifyReply) {
    try {
      const user = await userService.createUser(request.body);
      ans(reply, user, 'User created successfully', 201);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async login(request: FastifyRequest<{ Body: { phone: string; password: string } }>, reply: FastifyReply) {
    try {
      const { phone, password } = request.body;
      const { token, user } = await userService.login(phone, password);
      ans(reply, { token, user }, 'Logged in successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = await userService.getProfile(request.user!.id);
      console.log("user : ", user);
      ans(reply, user, 'Profile retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getUser(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    try {
      const user = await userService.getUserById(request.params.id);
      ans(reply, user, 'User retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getUsers(request: FastifyRequest<{
    Querystring: {
      role?: UserRole;
      status?: string;
      accountStatus?: string;
      page?: number;
      limit?: number;
      search?: string;
    }
  }>, reply: FastifyReply) {
    try {
      const users = await userService.getUsers({
        role: request.query.role,
        status: request.query.status as any,
        accountStatus: request.query.accountStatus as any,
        page: request.query.page,
        limit: request.query.limit,
        search: request.query.search,
      });
      ans(reply, users, 'Users retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async updateUser(request: FastifyRequest<{
    Params: { id: string };
    Body: typeof UpdateUserSchema._type;
  }>, reply: FastifyReply) {
    try {
      const user = await userService.updateUser(request.params.id, request.body);
      ans(reply, user, 'User updated successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async deleteUser(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    try {
      await userService.deleteUser(request.params.id);
      ans(reply, null, 'User deleted successfully', 204);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async verifyUser(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
    try {
      const user = await userService.verifyUser(request.params.id);
      ans(reply, user, 'User verified successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async updateStatus(request: FastifyRequest<{
    Params: { id: string };
    Body: { status: string };
  }>, reply: FastifyReply) {
    try {
      const user = await userService.updateAccountStatus(request.params.id, request.body.status as any);
      ans(reply, user, 'Status updated successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async initiatePasswordReset(
    request: FastifyRequest<{ Body: { email: string } }>,
    reply: FastifyReply
  ) {
    try {
      const { email } = request.body;
      await userService.initiatePasswordReset(email);
      ans(reply, null, 'If an account with that email exists, a password reset link has been sent', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async resetPassword(
    request: FastifyRequest<{
      Body: {
        userId: string;
        token: string;
        newPassword: string
      }
    }>,
    reply: FastifyReply
  ) {
    try {
      const { userId, token, newPassword } = request.body;
      await userService.resetPassword(userId, token, newPassword);
      ans(reply, null, 'Password reset successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async checkResetToken(
    request: FastifyRequest<{
      Querystring: {
        userId: string;
        token: string
      }
    }>,
    reply: FastifyReply
  ) {
    try {
      const { userId, token } = request.query;
      const isValid = await userService.checkPasswordResetToken(userId, token);
      ans(reply, { valid: isValid }, isValid ? 'Token is valid' : 'Invalid or expired token', isValid ? 200 : 400);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async sendVerificationEmail(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const userId = request.user!.id;
      await userService.sendVerificationEmail(userId);
      ans(reply, null, 'Verification email sent successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async verifyEmail(
    request: FastifyRequest<{
      Querystring: {
        token: string
      }
    }>,
    reply: FastifyReply
  ) {
    try {
      const userId = request.user!.id;
      const { token } = request.query;
      const user = await userService.verifyEmail(userId, token);
      ans(reply, user, 'Email verified successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }
}

export default new UserController();