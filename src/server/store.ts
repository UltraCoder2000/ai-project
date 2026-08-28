export type ContextCategory = 'document' | 'customer_data' | 'api_spec' | 'workflow' | 'guardrail';

export interface ContextItem {
  id: string;
  repositoryId: string;
  title: string;
  category: ContextCategory;
  content: string;
  tags: string[];
  priority: number; // 1 (highest) to 10 (lowest)
  enabled: boolean;
  version: number;
  updatedAt: string;
}

export interface Repository {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GuardrailRule {
  id: string;
  repositoryId: string;
  name: string;
  type: 'tone' | 'formatting' | 'prohibition' | 'security' | 'custom';
  rule: string;
  enabled: boolean;
}

class ConquextStore {
  private repositories: Repository[] = [];
  private items: ContextItem[] = [];
  private guardrails: GuardrailRule[] = [];

  constructor() {
    this.seedDefaults();
  }

  private seedDefaults() {
    const defaultRepoId = 'repo-default-acme';

    this.repositories = [
      {
        id: defaultRepoId,
        name: 'Acme Enterprise Core Context',
        description: 'Central business repository containing product specifications, customer policies, and guardrails for AI models.',
        isDefault: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'repo-fintech-hub',
        name: 'FinTech API & Security Rules',
        description: 'Context layer for financial API specs, compliance guidelines, and agent authorization scopes.',
        isDefault: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    this.items = [
      {
        id: 'item-1',
        repositoryId: defaultRepoId,
        title: 'Acme Corp Overview & Brand Guidelines',
        category: 'document',
        content: `Acme Corp is a B2B SaaS company delivering automated workflow tools for modern logistics.
Key Value Props: Real-time tracking, AI route optimization, zero-downtime integration.
Brand Tone: Professional, authoritative yet empathetic, clear, and direct. Avoid jargon or buzzwords.`,
        tags: ['brand', 'overview', 'core'],
        priority: 1,
        enabled: true,
        version: 2,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-2',
        repositoryId: defaultRepoId,
        title: 'Enterprise Customer Tier & SLA Specs',
        category: 'customer_data',
        content: `Tier 1 (Enterprise): 99.99% uptime guarantee, 15-minute response SLA, dedicated TAM.
Tier 2 (Pro): 99.9% uptime, 4-hour SLA.
Tier 3 (Starter): Community support, 24-hour response SLA.
Pricing policy: Custom invoicing for Enterprise; credit card auto-billing for Pro/Starter.`,
        tags: ['customer', 'sla', 'pricing'],
        priority: 2,
        enabled: true,
        version: 1,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-3',
        repositoryId: defaultRepoId,
        title: 'Shipment Tracking API Endpoint Spec',
        category: 'api_spec',
        content: `POST /api/v2/shipments/track
Headers: Authorization: Bearer <token>, X-Acme-OrgId: <id>
Payload: { "trackingNumber": string, "carrier": "FEDEX" | "UPS" | "DHL" }
Response: { "status": "IN_TRANSIT", "eta": "2025-03-01T14:00:00Z", "coordinates": { "lat": 37.7749, "lng": -122.4194 } }`,
        tags: ['api', 'tracking', 'developer'],
        priority: 3,
        enabled: true,
        version: 3,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'item-4',
        repositoryId: defaultRepoId,
        title: 'Refund & Incident Escalation Workflow',
        category: 'workflow',
        content: `Step 1: Validate customer org ID against Active Directory / Salesforce CRM.
Step 2: Check if incident refund request is under $5,000 threshold.
Step 3: If under $5k and SLA breach confirmed, trigger auto-credit via Payment Microservice.
Step 4: If over $5k, route ticket to Finance Lead via Slack webhook #finance-approvals.`,
        tags: ['workflow', 'refunds', 'support'],
        priority: 2,
        enabled: true,
        version: 1,
        updatedAt: new Date().toISOString()
      }
    ];

    this.guardrails = [
      {
        id: 'guard-1',
        repositoryId: defaultRepoId,
        name: 'PII & Security Redaction',
        type: 'security',
        rule: 'Never expose API raw bearer tokens, internal database connection strings, or customer PII (SSN, credit card details). Redact with [REDACTED].',
        enabled: true
      },
      {
        id: 'guard-2',
        repositoryId: defaultRepoId,
        name: 'Single Source of Truth Enforcement',
        type: 'prohibition',
        rule: 'Do not speculate or extrapolate business policies beyond the explicitly provided CONQUEXT context layer. If information is missing, request clarification.',
        enabled: true
      },
      {
        id: 'guard-3',
        repositoryId: defaultRepoId,
        name: 'Markdown Response Formatting',
        type: 'formatting',
        rule: 'Structure technical answers with clean markdown headings, bullet points, and code blocks with syntax highlighting.',
        enabled: true
      }
    ];
  }

  // Repositories
  getRepositories(): Repository[] {
    return this.repositories;
  }

  getRepositoryById(id: string): Repository | undefined {
    return this.repositories.find((r) => r.id === id);
  }

  createRepository(data: Omit<Repository, 'id' | 'createdAt' | 'updatedAt'>): Repository {
    const repo: Repository = {
      ...data,
      id: `repo-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (repo.isDefault) {
      this.repositories.forEach((r) => (r.isDefault = false));
    }
    this.repositories.push(repo);
    return repo;
  }

  // Items
  getItems(repositoryId?: string): ContextItem[] {
    if (repositoryId) {
      return this.items.filter((item) => item.repositoryId === repositoryId);
    }
    return this.items;
  }

  getItemById(id: string): ContextItem | undefined {
    return this.items.find((item) => item.id === id);
  }

  createItem(data: Omit<ContextItem, 'id' | 'version' | 'updatedAt'>): ContextItem {
    const item: ContextItem = {
      ...data,
      id: `item-${Date.now()}`,
      version: 1,
      updatedAt: new Date().toISOString()
    };
    this.items.push(item);
    return item;
  }

  updateItem(id: string, updates: Partial<Omit<ContextItem, 'id' | 'repositoryId'>>): ContextItem | undefined {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return undefined;

    const current = this.items[index];
    const updated: ContextItem = {
      ...current,
      ...updates,
      version: updates.content && updates.content !== current.content ? current.version + 1 : current.version,
      updatedAt: new Date().toISOString()
    };
    this.items[index] = updated;
    return updated;
  }

  deleteItem(id: string): boolean {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    this.items.splice(index, 1);
    return true;
  }

  // Guardrails
  getGuardrails(repositoryId?: string): GuardrailRule[] {
    if (repositoryId) {
      return this.guardrails.filter((g) => g.repositoryId === repositoryId);
    }
    return this.guardrails;
  }

  createGuardrail(data: Omit<GuardrailRule, 'id'>): GuardrailRule {
    const guardrail: GuardrailRule = {
      ...data,
      id: `guard-${Date.now()}`
    };
    this.guardrails.push(guardrail);
    return guardrail;
  }

  toggleGuardrail(id: string): GuardrailRule | undefined {
    const g = this.guardrails.find((rule) => rule.id === id);
    if (g) {
      g.enabled = !g.enabled;
    }
    return g;
  }

  deleteGuardrail(id: string): boolean {
    const index = this.guardrails.findIndex((g) => g.id === id);
    if (index === -1) return false;
    this.guardrails.splice(index, 1);
    return true;
  }
}

export const store = new ConquextStore();
