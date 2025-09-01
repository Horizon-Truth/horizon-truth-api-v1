import { FastifyRequest, FastifyReply } from 'fastify';
import { ans } from '../config/constants';
import gameScenarioService from '../services/game-scenario.service';

class GameScenarioController {
    async createScenario(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            const body = request.body as {
                title: string;
                icon: string;
                post: any;
                choices: any[];
                tip: string;
                feedback: any;
                difficultyLevel: number;
                categoryId: string;
            };
            const scenario = await gameScenarioService.createScenario(body);
            ans(reply, scenario, 'Scenario created successfully', 201);
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async getScenario(
        request: FastifyRequest<{
            Params: { id: string }
        }>,
        reply: FastifyReply
    ) {
        try {
            const id = request.params.id;
            const scenario = await gameScenarioService.getScenarioById(id);
            ans(reply, scenario, 'Scenario retrieved successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async getScenarios(
        request: FastifyRequest,
        reply: FastifyReply
    ) {
        try {
            console.log("Request Query:", request.query);
            const query = request.query as  {
                categoryId?: string;
                keyword?: string;
                difficultyLevel?: number;
                isActive?: boolean;
                page?: number;
                limit?: number;
            };
            const scenarios = await gameScenarioService.getScenarios(query);
            ans(reply, scenarios, 'Scenarios retrieved successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async updateScenario(
        request: FastifyRequest<{
            Params: { id: string };
        }>,
        reply: FastifyReply
    ) {
        try {
            const id = request.params.id;
            const body = request.body as {
                title: string;
                icon: string;
                post: any;
                choices: any[];
                tip: string;
                feedback: any;
                difficultyLevel: number;
                categoryId: string;
                isActive: boolean;
            };
            const scenario = await gameScenarioService.updateScenario(id, body);
            ans(reply, scenario, 'Scenario updated successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async deleteScenario(
        request: FastifyRequest<{
            Params: { id: string }
        }>,
        reply: FastifyReply
    ) {
        try {
            const id = request.params.id;
            await gameScenarioService.deleteScenario(id);
            ans(reply, null, 'Scenario deleted successfully', 204);
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }

    async getScenariosByCategory(
        request: FastifyRequest<{
            Params: { categoryId: string }
        }>,
        reply: FastifyReply
    ) {
        try {
            const categoryId = request.params.categoryId;
            const scenarios = await gameScenarioService.getScenariosByCategory(categoryId);
            ans(reply, scenarios, 'Scenarios retrieved successfully');
        } catch (error: any) {
            ans(reply, null, error.message, error.statusCode || 500, false);
        }
    }
}

export default new GameScenarioController();