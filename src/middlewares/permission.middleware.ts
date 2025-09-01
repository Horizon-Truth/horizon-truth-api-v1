import { FastifyRequest, FastifyReply } from 'fastify';
import { AppDataSource } from "../config/data-source";
import { User } from "../entities/user.entity";
import { ans } from '../config/constants';
import { UserRole } from '../entities/user.entity';

export const checkPermission = (requiredRoles: UserRole[]) => {
    return async (req: FastifyRequest, reply: FastifyReply) => {
        try {
            const userRepository = AppDataSource.getRepository(User);
            const user = await userRepository.findOne({
                where: { id: req.user!.id }
            });

            if (!user) {
                ans(reply, null, "Unauthorized", 401, false);
                return;
            }

            // Check if user has any of the required roles
            const hasRequiredRole = requiredRoles.some(role =>
                user.role.includes(role)
            );

            if (!hasRequiredRole) {
                ans(reply, null, "Forbidden: Insufficient permissions", 403, false);
                return;
            }

            // Continue to the next handler if permission check passes
        } catch (error) {
            console.error('Error checking permissions:', error);
            ans(reply, null, "Error checking permissions", 500, false);
        }
    };
};

export async function checkRoles(
    userId: string,
    requiredRoles: UserRole[]
): Promise<boolean> {
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
        where: { id: userId }
    });

    if (!user) {
        return false;
    }

    return requiredRoles.some(role => user.role.includes(role));
}

export async function checkRoleHierarchy(
    currentUserId: string,
    targetUserRole: UserRole
): Promise<boolean> {
    const userRepository = AppDataSource.getRepository(User);
    const currentUser = await userRepository.findOne({
        where: { id: currentUserId }
    });

    if (!currentUser) {
        return false;
    }

    // Define role hierarchy
    const roleHierarchy: Record<UserRole, number> = {
        [UserRole.SUPERADMIN]: 4,
        [UserRole.ADMIN]: 3,
        [UserRole.AGENT]: 2,
        [UserRole.FARMER]: 1
    };

    const currentUserLevel = roleHierarchy[currentUser.role] || 0;

    const targetRoleLevel = roleHierarchy[targetUserRole] || 0;

    return currentUserLevel >= targetRoleLevel;
}

export const checkPermissionsToCreateUser = async (req: FastifyRequest, reply: FastifyReply) => {
    try {
        const userId = req.user!.id;
        const { roles } = req.body as { roles: UserRole[] };

        if (!userId) {
            ans(reply, null, 'Unauthorized: User not found', 401, false);
            return;
        }

        if (!roles || !Array.isArray(roles) || roles.length === 0) {
            ans(reply, null, 'Bad Request: Roles are required', 400, false);
            return;
        }

        const userRepository = AppDataSource.getRepository(User);
        const currentUser = await userRepository.findOne({
            where: { id: userId }
        });

        if (!currentUser) {
            ans(reply, null, 'Unauthorized: User not found', 401, false);
            return;
        }

        // Check if current user is superadmin (can create any role)
        if (currentUser.role.includes(UserRole.SUPERADMIN)) {
            return; // Allow creation
        }

        // Check if current user is admin (can create agents and farmers)
        if (currentUser.role.includes(UserRole.ADMIN)) {
            const allowedRoles = [UserRole.AGENT, UserRole.FARMER];
            const hasInvalidRole = roles.some(role => !allowedRoles.includes(role));

            if (hasInvalidRole) {
                ans(reply, null, 'Forbidden: Admin can only create Agents and Farmers', 403, false);
                return;
            }
            return; // Allow creation
        }

        // Agents and Farmers cannot create users
        ans(reply, null, 'Forbidden: Insufficient permissions to create users', 403, false);

    } catch (error) {
        console.error('Permission check failed:', error);
        ans(reply, null, 'Internal server error', 500, false);
    }
};

export const checkPermissionsToDeleteUser = async (req: FastifyRequest, reply: FastifyReply) => {
    try {
        const currentUserId = req.user!.id;
        const { id: targetUserId } = req.params as { id: string };

        if (!currentUserId) {
            ans(reply, null, 'Unauthorized: User not found', 401, false);
            return;
        }

        if (!targetUserId) {
            ans(reply, null, 'Bad Request: User ID is required', 400, false);
            return;
        }

        const userRepository = AppDataSource.getRepository(User);
        const currentUser = await userRepository.findOne({
            where: { id: currentUserId }
        });

        const targetUser = await userRepository.findOne({
            where: { id: targetUserId }
        });

        if (!currentUser || !targetUser) {
            ans(reply, null, 'User not found', 404, false);
            return;
        }

        // Superadmin can delete anyone
        if (currentUser.role.includes(UserRole.SUPERADMIN)) {
            return; // Allow deletion
        }

        // Admin can delete agents and farmers
        if (currentUser.role.includes(UserRole.ADMIN)) {
            const canDelete =
                targetUser.role === UserRole.AGENT || targetUser.role === UserRole.FARMER;


            if (canDelete) {
                return; // Allow deletion
            }
        }

        // Users can delete themselves
        if (currentUserId === targetUserId) {
            return; // Allow self-deletion
        }

        ans(reply, null, 'Forbidden: Insufficient permissions to delete user', 403, false);

    } catch (error) {
        console.error('Permission check failed:', error);
        ans(reply, null, 'Internal server error', 500, false);
    }
};

export async function userHasRole(userId: string, requiredRoles: UserRole[]): Promise<boolean> {
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
        where: { id: userId }
    });

    if (!user) return false;

    return requiredRoles.some(role => user.role.includes(role));
}

export function requireRoles(requiredRoles: UserRole[]) {
    return async (req: FastifyRequest, reply: FastifyReply) => {
        try {
            if (!req.user) {
                ans(reply, null, 'Unauthorized', 401, false);
                return;
            }

            const hasRequiredRoles = await checkRoles(req.user.id, requiredRoles);
            if (!hasRequiredRoles) {
                ans(reply, null, 'Insufficient permissions', 403, false);
                return;
            }
        } catch (error) {
            console.error('Role check error:', error);
            ans(reply, null, 'Failed to check permissions', 500, false);
        }
    };
}

export function requireRoleHierarchy(targetRole: UserRole) {
    return async (req: FastifyRequest, reply: FastifyReply) => {
        try {
            if (!req.user) {
                ans(reply, null, 'Unauthorized', 401, false);
                return;
            }

            const hasPermission = await checkRoleHierarchy(req.user.id, targetRole);
            if (!hasPermission) {
                ans(reply, null, 'Insufficient permissions for this role level', 403, false);
                return;
            }
        } catch (error) {
            console.error('Role hierarchy check error:', error);
            ans(reply, null, 'Failed to check role hierarchy', 500, false);
        }
    };
}

export async function checkPermissionsWithHierarchy(
    userId: string,
    requiredRoles: UserRole[],
    options?: {
        allowSelf?: boolean;
        targetUserId?: string;
    }
): Promise<boolean> {
    const {
        allowSelf = false,
        targetUserId
    } = options || {};

    const userRepository = AppDataSource.getRepository(User);
    const currentUser = await userRepository.findOne({
        where: { id: userId }
    });

    if (!currentUser) {
        return false;
    }

    // Allow self-operation if enabled
    if (allowSelf && targetUserId && userId === targetUserId) {
        return true;
    }

    // Superadmin has all permissions
    if (currentUser.role.includes(UserRole.SUPERADMIN)) {
        return true;
    }

    // Check if user has any of the required roles
    const hasDirectRoles = requiredRoles.some(role =>
        currentUser.role.includes(role)
    );

    if (hasDirectRoles) {
        // If target user is provided, check role hierarchy
        if (targetUserId) {
            const targetUser = await userRepository.findOne({
                where: { id: targetUserId }
            });

            if (!targetUser) {
                return false;
            }

            const roleHierarchy: Record<UserRole, number> = {
                [UserRole.SUPERADMIN]: 4,
                [UserRole.ADMIN]: 3,
                [UserRole.AGENT]: 2,
                [UserRole.FARMER]: 1
            };
            const currentUserLevel = roleHierarchy[currentUser.role] || 0;
            const targetUserLevel = roleHierarchy[targetUser.role] || 0;

            return currentUserLevel >= targetUserLevel;
        }

        return true;
    }

    return false;
}

export async function canManageResource(
    currentUserId: string,
    resourceOwnerId: string,
    resourceType: 'farm' | 'analysis' | 'farmer'
): Promise<boolean> {
    const userRepository = AppDataSource.getRepository(User);
    const currentUser = await userRepository.findOne({
        where: { id: currentUserId }
    });

    if (!currentUser) {
        return false;
    }

    if (currentUser.role.includes(UserRole.SUPERADMIN) ||
        currentUser.role.includes(UserRole.ADMIN)) {
        return true;
    }

    if (currentUser.role.includes(UserRole.AGENT)) {
        return currentUserId === resourceOwnerId;
    }

    if (currentUser.role.includes(UserRole.FARMER)) {
        return currentUserId === resourceOwnerId;
    }

    return false;
}