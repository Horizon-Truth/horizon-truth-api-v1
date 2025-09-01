import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Contact, ContactSubject, ContactStatus } from '../entities/contactus.entity';
import {
  NotFoundError,
  BadRequestError,
} from '../config/errors';
import { z } from 'zod';


export const contactFormSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional(),
  subject: z.nativeEnum(ContactSubject),
  message: z.string().min(10, 'Message must be at least 10 characters'),
  consent: z.boolean().refine(val => val === true, 'You must consent to continue')
});

export type ContactFormData = z.infer<typeof contactFormSchema>;

class ContactService {
  private contactRepository: Repository<Contact>;

  constructor() {
    this.contactRepository = AppDataSource.getRepository(Contact);
  }

  async createContact(data: ContactFormData): Promise<Contact> {
    // Validate input
    const validatedData = contactFormSchema.parse(data);

    const contact = this.contactRepository.create({
      ...validatedData,
      status: ContactStatus.NEW,
      lastActivityAt: new Date()
    });

    return await this.contactRepository.save(contact);
  }

  async getContactById(id: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({ where: { id } });

    if (!contact) {
      throw new NotFoundError('Contact not found');
    }

    return contact;
  }

  async getContacts(filters: {
    status?: ContactStatus;
    subject?: ContactSubject;
    assignedTo?: string;
    isArchived?: boolean;
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<{ data: Contact[]; meta: any }> {
    const {
      status,
      subject,
      assignedTo,
      isArchived = false,
      page = 1,
      limit = 20,
      search,
    } = filters;

    const skip = (page - 1) * limit;

    const query = this.contactRepository
      .createQueryBuilder('contact')
      .where('contact.isArchived = :isArchived', { isArchived })
      .orderBy('contact.lastActivityAt', 'DESC')
      .skip(skip)
      .take(limit);

    if (status) {
      query.andWhere('contact.status = :status', { status });
    }

    if (subject) {
      query.andWhere('contact.subject = :subject', { subject });
    }

    if (assignedTo) {
      query.andWhere('contact.assignedTo = :assignedTo', { assignedTo });
    }

    if (search) {
      query.andWhere(
        '(contact.firstName ILIKE :search OR contact.lastName ILIKE :search OR contact.email ILIKE :search OR contact.message ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    const [contacts, total] = await query.getManyAndCount();

    return {
      data: contacts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateContact(id: string, data: Partial<Contact>): Promise<Contact> {
    const contact = await this.contactRepository.findOne({ where: { id } });

    if (!contact) {
      throw new NotFoundError('Contact not found');
    }

    // Update last activity timestamp
    data.lastActivityAt = new Date();

    Object.assign(contact, data);
    return await this.contactRepository.save(contact);
  }

  async deleteContact(id: string): Promise<void> {
    const contact = await this.contactRepository.findOne({ where: { id } });

    if (!contact) {
      throw new NotFoundError('Contact not found');
    }

    await this.contactRepository.remove(contact);
  }

  async addNote(id: string, note: { content: string; createdBy: string }): Promise<Contact> {
    const contact = await this.contactRepository.findOne({ where: { id } });

    if (!contact) {
      throw new NotFoundError('Contact not found');
    }

    const newNote = {
      content: note.content,
      createdAt: new Date(),
      createdBy: note.createdBy
    };

    contact.notes = contact.notes ? [...contact.notes, newNote] : [newNote];
    contact.lastActivityAt = new Date();

    return await this.contactRepository.save(contact);
  }

  async getContactStats(): Promise<any> {
    const stats = await this.contactRepository
      .createQueryBuilder('contact')
      .select('contact.status', 'status')
      .addSelect('COUNT(contact.id)', 'count')
      .where('contact.isArchived = :isArchived', { isArchived: false })
      .groupBy('contact.status')
      .getRawMany();

    const subjectStats = await this.contactRepository
      .createQueryBuilder('contact')
      .select('contact.subject', 'subject')
      .addSelect('COUNT(contact.id)', 'count')
      .where('contact.isArchived = :isArchived', { isArchived: false })
      .groupBy('contact.subject')
      .getRawMany();

    const total = await this.contactRepository.count({ where: { isArchived: false } });
    const newContacts = await this.contactRepository.count({ 
      where: { status: ContactStatus.NEW, isArchived: false } 
    });

    return {
      total,
      new: newContacts,
      byStatus: stats.reduce((acc, stat) => {
        acc[stat.status] = parseInt(stat.count);
        return acc;
      }, {}),
      bySubject: subjectStats.reduce((acc, stat) => {
        acc[stat.subject] = parseInt(stat.count);
        return acc;
      }, {})
    };
  }

  async archiveContact(id: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({ where: { id } });

    if (!contact) {
      throw new NotFoundError('Contact not found');
    }

    contact.isArchived = true;
    contact.lastActivityAt = new Date();

    return await this.contactRepository.save(contact);
  }

  async bulkUpdateStatus(ids: string[], status: ContactStatus): Promise<void> {
    await this.contactRepository
      .createQueryBuilder()
      .update(Contact)
      .set({ status, lastActivityAt: new Date() })
      .where('id IN (:...ids)', { ids })
      .execute();
  }
}

export default new ContactService();