import { FastifyRequest, FastifyReply } from 'fastify';
import { Feedback, FeedbackStatus, FeedbackPriority } from '../entities/feedback-status.entity';
import { AppDataSource } from '../config/data-source';
import { 
  CreateFeedbackInput, 
  UpdateFeedbackInput, 
  AddNoteInput, 
  BulkUpdateStatusInput 
} from '../config/schemas/feedback.schema';

const feedbackRepository = AppDataSource.getRepository(Feedback);

export class FeedbackController {
  async createFeedback(request: FastifyRequest, reply: FastifyReply) {
    try {
      const input = request.body as CreateFeedbackInput;
      const ipAddress = request.ip;
      const userAgent = request.headers['user-agent'];

      // Check for similar feedback (same phone and similar comment within last 24 hours)
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const similarFeedback = await feedbackRepository
        .createQueryBuilder('feedback')
        .where('feedback.phone = :phone', { phone: input.phone })
        .andWhere('feedback.createdAt > :date', { date: twentyFourHoursAgo })
        .andWhere('feedback.comment LIKE :comment', { comment: `%${input.comment.substring(0, 20)}%` })
        .getOne();

      if (similarFeedback) {
        return reply.status(409).send({
          error: 'Duplicate feedback',
          message: 'Similar feedback was already submitted recently',
          existingId: similarFeedback.id
        });
      }

      // Auto-assign priority based on rating
      const autoPriority = input.rating <= 2 ? FeedbackPriority.HIGH : 
                          input.rating === 3 ? FeedbackPriority.MEDIUM : 
                          FeedbackPriority.LOW;

      const feedback = feedbackRepository.create({
        ...input,
        priority: autoPriority,
        ipAddress,
        userAgent
      });

      const savedFeedback = await feedbackRepository.save(feedback);

      return reply.status(201).send({
        message: 'Feedback submitted successfully',
        data: savedFeedback
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to submit feedback'
      });
    }
  }

  async getFeedbacks(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { status, priority, systemName, page = 1, limit = 20 } = request.query as any;
      
      const query = feedbackRepository
        .createQueryBuilder('feedback')
        .where('feedback.isArchived = :isArchived', { isArchived: false });

      if (status) {
        query.andWhere('feedback.status = :status', { status });
      }

      if (priority) {
        query.andWhere('feedback.priority = :priority', { priority });
      }

      if (systemName) {
        query.andWhere('feedback.systemName LIKE :systemName', { systemName: `%${systemName}%` });
      }

      const [feedbacks, total] = await query
        .orderBy('feedback.createdAt', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return reply.send({
        data: feedbacks,
        meta: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to fetch feedbacks'
      });
    }
  }

  async getFeedback(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      
      const feedback = await feedbackRepository.findOne({
        where: { id }
      });

      if (!feedback) {
        return reply.status(404).send({
          error: 'Not Found',
          message: 'Feedback not found'
        });
      }

      return reply.send({ data: feedback });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to fetch feedback'
      });
    }
  }

  async updateFeedback(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const input = request.body as UpdateFeedbackInput;

      const feedback = await feedbackRepository.findOne({
        where: { id }
      });

      if (!feedback) {
        return reply.status(404).send({
          error: 'Not Found',
          message: 'Feedback not found'
        });
      }

      await feedbackRepository.update(id, {
        ...input,
        lastActivityAt: new Date()
      });

      const updatedFeedback = await feedbackRepository.findOne({
        where: { id }
      });

      return reply.send({
        message: 'Feedback updated successfully',
        data: updatedFeedback
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to update feedback'
      });
    }
  }

  async deleteFeedback(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };

      const feedback = await feedbackRepository.findOne({
        where: { id }
      });

      if (!feedback) {
        return reply.status(404).send({
          error: 'Not Found',
          message: 'Feedback not found'
        });
      }

      await feedbackRepository.delete(id);

      return reply.send({
        message: 'Feedback deleted successfully'
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to delete feedback'
      });
    }
  }

  async addNote(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const input = request.body as AddNoteInput;
      const user = (request as any).user;

      const feedback = await feedbackRepository.findOne({
        where: { id }
      });

      if (!feedback) {
        return reply.status(404).send({
          error: 'Not Found',
          message: 'Feedback not found'
        });
      }

      const newNote = {
        content: input.content,
        createdAt: new Date(),
        createdBy: user.username || user.id
      };

      const updatedNotes = [...(feedback.notes || []), newNote];

      await feedbackRepository.update(id, {
        notes: updatedNotes,
        lastActivityAt: new Date()
      });

      const updatedFeedback = await feedbackRepository.findOne({
        where: { id }
      });

      return reply.send({
        message: 'Note added successfully',
        data: updatedFeedback
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to add note'
      });
    }
  }

  async getStats(request: FastifyRequest, reply: FastifyReply) {
    try {
      const stats = await feedbackRepository
        .createQueryBuilder('feedback')
        .select('feedback.systemName', 'systemName')
        .addSelect('COUNT(feedback.id)', 'total')
        .addSelect('AVG(feedback.rating)', 'averageRating')
        .addSelect('feedback.status', 'status')
        .addSelect('feedback.priority', 'priority')
        .where('feedback.isArchived = :isArchived', { isArchived: false })
        .groupBy('feedback.systemName')
        .addGroupBy('feedback.status')
        .addGroupBy('feedback.priority')
        .getRawMany();

      const ratingDistribution = await feedbackRepository
        .createQueryBuilder('feedback')
        .select('feedback.rating', 'rating')
        .addSelect('COUNT(feedback.id)', 'count')
        .where('feedback.isArchived = :isArchived', { isArchived: false })
        .groupBy('feedback.rating')
        .orderBy('feedback.rating')
        .getRawMany();

      const cityDistribution = await feedbackRepository
        .createQueryBuilder('feedback')
        .select('feedback.city', 'city')
        .addSelect('COUNT(feedback.id)', 'count')
        .where('feedback.isArchived = :isArchived', { isArchived: false })
        .groupBy('feedback.city')
        .orderBy('count', 'DESC')
        .limit(10)
        .getRawMany();

      return reply.send({
        data: {
          stats,
          ratingDistribution,
          cityDistribution
        }
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to fetch statistics'
      });
    }
  }

  async archiveFeedback(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };

      const feedback = await feedbackRepository.findOne({
        where: { id }
      });

      if (!feedback) {
        return reply.status(404).send({
          error: 'Not Found',
          message: 'Feedback not found'
        });
      }

      await feedbackRepository.update(id, {
        isArchived: true,
        lastActivityAt: new Date()
      });

      return reply.send({
        message: 'Feedback archived successfully'
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to archive feedback'
      });
    }
  }

  async bulkUpdateStatus(request: FastifyRequest, reply: FastifyReply) {
    try {
      const input = request.body as BulkUpdateStatusInput;

      await feedbackRepository
        .createQueryBuilder()
        .update(Feedback)
        .set({ 
          status: input.status,
          lastActivityAt: new Date()
        })
        .where('id IN (:...ids)', { ids: input.ids })
        .execute();

      return reply.send({
        message: `Status updated for ${input.ids.length} feedback entries`
      });
    } catch (error) {
      request.log.error(error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to bulk update status'
      });
    }
  }
}

export default new FeedbackController();