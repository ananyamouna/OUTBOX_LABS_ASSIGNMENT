import { Client } from '@elastic/elasticsearch';
import { config } from '../config/env';
import { prisma } from '../config/prisma';

export interface EmailDocument {
  id: string;
  userId: string;
  recipientEmail: string;
  senderEmail: string;
  subject: string;
  body: string;
  status: string;
  scheduledAt: string;
  sentAt?: string | null;
  etherealPreviewUrl?: string | null;
  createdAt: string;
}

class ElasticService {
  private client: Client;
  private isConnected = false;
  private indexName = 'emails';

  constructor() {
    this.client = new Client({
      node: config.elasticsearchUrl,
      maxRetries: 2,
      requestTimeout: 3000,
    });
  }

  async init(): Promise<boolean> {
    try {
      const ping = await this.client.ping();
      if (ping) {
        this.isConnected = true;
        console.log(`[Elasticsearch] Connected successfully to ${config.elasticsearchUrl}`);
        await this.ensureIndex();
        return true;
      }
    } catch (err: any) {
      this.isConnected = false;
      console.warn(`[Elasticsearch] Elasticsearch not reachable at ${config.elasticsearchUrl} (${err.message}). Database fallback search will be active.`);
    }
    return false;
  }

  private async ensureIndex() {
    if (!this.isConnected) return;
    try {
      const exists = await this.client.indices.exists({ index: this.indexName });
      if (!exists) {
        await this.client.indices.create({
          index: this.indexName,
          body: {
            mappings: {
              properties: {
                id: { type: 'keyword' },
                userId: { type: 'keyword' },
                recipientEmail: { type: 'text', fields: { keyword: { type: 'keyword' } } },
                senderEmail: { type: 'text', fields: { keyword: { type: 'keyword' } } },
                subject: { type: 'text' },
                body: { type: 'text' },
                status: { type: 'keyword' },
                scheduledAt: { type: 'date' },
                sentAt: { type: 'date' },
                etherealPreviewUrl: { type: 'keyword' },
                createdAt: { type: 'date' },
              },
            },
          },
        });
        console.log(`[Elasticsearch] Index '${this.indexName}' created successfully.`);
      }
    } catch (err: any) {
      console.warn(`[Elasticsearch] Error ensuring index: ${err.message}`);
    }
  }

  async indexEmail(doc: EmailDocument): Promise<boolean> {
    if (!this.isConnected) {
      // Re-check once in case ES just came up
      const online = await this.init();
      if (!online) return false;
    }

    try {
      await this.client.index({
        index: this.indexName,
        id: doc.id,
        document: doc,
        refresh: 'wait_for',
      });
      return true;
    } catch (err: any) {
      console.warn(`[Elasticsearch] Failed to index document ${doc.id}: ${err.message}`);
      return false;
    }
  }

  async searchEmails(query: string, userId: string, status?: string): Promise<{ results: any[]; provider: 'elasticsearch' | 'database' }> {
    // Attempt Elasticsearch first
    if (this.isConnected) {
      try {
        const mustClauses: any[] = [{ term: { userId } }];

        if (status) {
          mustClauses.push({ term: { status } });
        }

        if (query && query.trim() !== '') {
          mustClauses.push({
            multi_match: {
              query,
              fields: ['recipientEmail^3', 'senderEmail^2', 'subject^2', 'body'],
              fuzziness: 'AUTO',
            },
          });
        }

        const response = await this.client.search<EmailDocument>({
          index: this.indexName,
          query: {
            bool: {
              must: mustClauses,
            },
          },
          sort: [{ scheduledAt: { order: 'desc' } }],
          size: 100,
        });

        const hits = response.hits.hits.map((hit) => hit._source);
        return { results: hits, provider: 'elasticsearch' };
      } catch (err: any) {
        console.warn(`[Elasticsearch] Search query failed, falling back to DB: ${err.message}`);
      }
    }

    // Database fallback
    const whereClause: any = { userId };
    if (status) {
      whereClause.status = status;
    }
    if (query && query.trim() !== '') {
      whereClause.OR = [
        { recipientEmail: { contains: query } },
        { senderEmail: { contains: query } },
        { subject: { contains: query } },
        { body: { contains: query } },
      ];
    }

    const dbResults = await prisma.emailJob.findMany({
      where: whereClause,
      orderBy: { scheduledAt: 'desc' },
      take: 100,
    });

    return { results: dbResults, provider: 'database' };
  }

  getIsConnected(): boolean {
    return this.isConnected;
  }
}

export const elasticService = new ElasticService();
