export interface MemoryTurn {
  role: "user" | "assistant";
  content: string;
  metadata?: {
    sourcesUsed?: string[];
    citationsCount?: number;
    timestamp?: string;
  };
}

export interface ZepMemoryContext {
  summary?: string;
  facts?: string[];
  recentTurns: MemoryTurn[];
}

class ZepMemoryService {
  private apiKey: string | undefined;
  private baseUrl = "https://api.getzep.com/api/v2";
  private sessionsMemory = new Map<string, MemoryTurn[]>();
  private sessionSummaries = new Map<string, string>();
  private sessionEntities = new Map<string, Set<string>>();

  constructor() {
    this.apiKey = process.env.ZEP_API_KEY;
  }

  async addMemoryTurn(sessionId: string, turn: MemoryTurn): Promise<void> {
    const turns = this.sessionsMemory.get(sessionId) || [];
    turns.push({
      ...turn,
      metadata: {
        ...turn.metadata,
        timestamp: new Date().toISOString(),
      },
    });
    this.sessionsMemory.set(sessionId, turns);

    // Track topics/entities and rolling conversational summary
    if (turn.role === "user") {
      const priorSummary = this.sessionSummaries.get(sessionId);
      const userQueries = turns
        .filter((t) => t.role === "user")
        .map((t) => `"${t.content}"`);
      this.sessionSummaries.set(
        sessionId,
        priorSummary
          ? `Topics discussed in this research session: ${userQueries.slice(-4).join(" -> ")}.`
          : `User started researching: "${turn.content}".`
      );

      const entities = this.sessionEntities.get(sessionId) || new Set<string>();
      const capitalized = turn.content.match(/\b[A-Z][a-zA-Z0-9-]{2,}\b/g) || [];
      for (const word of capitalized) {
        if (!["What", "Which", "Where", "When", "Explain", "How", "Does"].includes(word)) {
          entities.add(word);
        }
      }
      this.sessionEntities.set(sessionId, entities);
    }

    if (turn.metadata?.sourcesUsed) {
      const entities = this.sessionEntities.get(sessionId) || new Set<string>();
      for (const s of turn.metadata.sourcesUsed) {
        entities.add(`Source: ${s}`);
      }
      this.sessionEntities.set(sessionId, entities);
    }

    if (!this.apiKey || this.apiKey.includes("placeholder")) {
      return;
    }

    try {
      await fetch(`${this.baseUrl}/sessions/${sessionId}/memory`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            {
              role: turn.role,
              content: turn.content,
              metadata: turn.metadata,
            },
          ],
        }),
      });
    } catch (err: any) {
      console.warn("Zep memory sync notice, using local memory store:", err?.message);
    }
  }

  async getSessionContext(sessionId: string): Promise<ZepMemoryContext> {
    const localTurns = this.sessionsMemory.get(sessionId) || [];
    const localSummary = this.sessionSummaries.get(sessionId) || "Active research session.";
    const entities = Array.from(this.sessionEntities.get(sessionId) || []);

    if (this.apiKey && !this.apiKey.includes("placeholder")) {
      try {
        const res = await fetch(`${this.baseUrl}/sessions/${sessionId}/memory`, {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          return {
            summary: data.summary?.content || localSummary,
            facts: data.facts || entities,
            recentTurns: data.messages || localTurns,
          };
        }
      } catch (err: any) {
        console.warn("Zep fetch notice, returning local memory context:", err?.message);
      }
    }

    return {
      summary: localSummary,
      facts: [
        "User is conducting grounded literature research in ThoughtBubble.",
        `Total conversation turns recorded: ${localTurns.length}`,
        ...entities.map((e) => `Tracked entity / topic: ${e}`),
      ],
      recentTurns: localTurns.slice(-10),
    };
  }
}

const globalForZep = globalThis as unknown as {
  __thoughtBubbleZep?: ZepMemoryService;
};

export const zepMemoryService =
  globalForZep.__thoughtBubbleZep ?? (globalForZep.__thoughtBubbleZep = new ZepMemoryService());
