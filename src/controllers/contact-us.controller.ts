import { FastifyRequest, FastifyReply } from 'fastify';
import contactService from '../services/contact-us.service';
import { ContactStatus, ContactSubject } from '../entities/contactus.entity';
import { ans } from '../config/constants';

class ContactController {
  async createContact(
    request: FastifyRequest, 
    reply: FastifyReply
  ) {
    try {
        const body = request.body as {
        firstName: string;
        lastName: string;
        email: string;
        phone?: string;
        subject: ContactSubject;
        message: string;
        consent: boolean;
      };
      const contact = await contactService.createContact(body);
      ans(reply, contact, 'Contact message submitted successfully', 201);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getContact(
    request: FastifyRequest<{ 
      Params: { id: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const contact = await contactService.getContactById(request.params.id);
      ans(reply, contact, 'Contact retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getContacts(
    request: FastifyRequest<{ 
      Querystring: { 
        status?: ContactStatus;
        subject?: ContactSubject;
        assignedTo?: string;
        isArchived?: boolean;
        page?: number;
        limit?: number;
        search?: string;
      } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const contacts = await contactService.getContacts(request.query);
      ans(reply, contacts, 'Contacts retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async updateContact(
    request: FastifyRequest<{ 
      Params: { id: string };
      Body: Partial<{
        status: ContactStatus;
        assignedTo: string;
        priority: number;
        isArchived: boolean;
      }>;
    }>, 
    reply: FastifyReply
  ) {
    try {
      const contact = await contactService.updateContact(request.params.id, request.body);
      ans(reply, contact, 'Contact updated successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async deleteContact(
    request: FastifyRequest<{ 
      Params: { id: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      await contactService.deleteContact(request.params.id);
      ans(reply, null, 'Contact deleted successfully', 204);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async addNote(
    request: FastifyRequest<{ 
      Params: { id: string };
      Body: { content: string };
    }>, 
    reply: FastifyReply
  ) {
    try {
      const userId = request.user?.id || 'system';
      const contact = await contactService.addNote(request.params.id, {
        content: request.body.content,
        createdBy: userId
      });
      ans(reply, contact, 'Note added successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getStats(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const stats = await contactService.getContactStats();
      ans(reply, stats, 'Contact statistics retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async archiveContact(
    request: FastifyRequest<{ 
      Params: { id: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const contact = await contactService.archiveContact(request.params.id);
      ans(reply, contact, 'Contact archived successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async bulkUpdateStatus(
    request: FastifyRequest<{ 
      Body: {
        ids: string[];
        status: ContactStatus;
      } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      await contactService.bulkUpdateStatus(request.body.ids, request.body.status);
      ans(reply, null, 'Contacts updated successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }
}

export default new ContactController();