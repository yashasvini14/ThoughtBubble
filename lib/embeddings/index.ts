import OpenAI from "openai";

export const VECTOR_DIM = 1536;
export const EMBEDDING_MODEL_NAME =
  process.env.EMBEDDING_MODEL || "text-embedding-3-small";

const openaiApiKey = process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY;
let openaiClient: OpenAI | null = null;

if (openaiApiKey && !openaiApiKey.includes("placeholder")) {
  openaiClient = new OpenAI({
    apiKey: openaiApiKey,
    baseURL:
      process.env.OPENROUTER_API_KEY && !process.env.OPENAI_API_KEY
        ? "https://openrouter.ai/api/v1"
        : undefined,
  });
}

/**
 * Generate high-dimensional vector embeddings for text chunks and queries.
 * Uses OpenAI/OpenRouter embeddings when credentials are configured, with
 * deterministic semantic feature projection fallback for offline operation.
 */
export async function getEmbedding(text: string): Promise<number[]> {
  const sanitized = text.replace(/\n+/g, " ").trim();

  if (openaiClient) {
    try {
      const response = await openaiClient.embeddings.create({
        model: EMBEDDING_MODEL_NAME,
        input: sanitized.slice(0, 8000),
      });
      return response.data[0].embedding;
    } catch (err: any) {
      console.warn("External embedding provider error, using semantic projection:", err?.message);
    }
  }

  return generateSemanticProjection(sanitized, VECTOR_DIM);
}

function generateSemanticProjection(input: string, dim: number): number[] {
  const vector = new Array(dim).fill(0);
  const words = input.toLowerCase().match(/\b\w+\b/g) || [input.toLowerCase()];

  for (const word of words) {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash << 5) - hash + word.charCodeAt(i);
      hash |= 0;
    }
    const idx = Math.abs(hash) % dim;
    const sign = (hash & 1) === 0 ? 1 : -1;
    vector[idx] += sign;

    for (let j = 0; j < word.length - 2; j++) {
      const subHash = word.charCodeAt(j) * 31 + word.charCodeAt(j + 1) * 17 + word.charCodeAt(j + 2);
      const subIdx = Math.abs(subHash) % dim;
      vector[subIdx] += 0.5;
    }
  }

  let sumSq = 0;
  for (let i = 0; i < dim; i++) {
    sumSq += vector[i] * vector[i];
  }
  const norm = Math.sqrt(sumSq) || 1;
  return vector.map((v) => v / norm);
}
