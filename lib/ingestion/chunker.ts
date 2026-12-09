export interface ChunkMetadata {
  pageNumber?: number;
  timestampSec?: number;
  heading?: string;
  sourceTitle: string;
}

export interface TextChunk {
  id: string;
  chunkIndex: number;
  content: string;
  pageNumber?: number;
  timestampSec?: number;
  tokenCount: number;
}

export interface ChunkOptions {
  chunkSize?: number; // Approximate word count per chunk
  chunkOverlap?: number; // Word overlap
}

/**
 * Splits extracted source text into clean, overlapping, boundary-aware chunks.
 */
export function chunkDocumentText(
  sourceId: string,
  pages: Array<{ pageNumber: number; text: string; timestampSec?: number }>,
  options: ChunkOptions = {}
): TextChunk[] {
  const chunkSize = options.chunkSize || 350;
  const chunkOverlap = options.chunkOverlap || 50;

  const results: TextChunk[] = [];
  let globalChunkIndex = 0;

  for (const page of pages) {
    const rawParagraphs = page.text
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    let currentWords: string[] = [];
    let currentParagraphs: string[] = [];

    for (const paragraph of rawParagraphs) {
      const words = paragraph.split(/\s+/);

      if (currentWords.length + words.length > chunkSize && currentWords.length > 0) {
        // Create chunk
        const chunkContent = currentParagraphs.join("\n\n");
        results.push({
          id: `chunk_${sourceId}_${globalChunkIndex}`,
          chunkIndex: globalChunkIndex,
          content: chunkContent,
          pageNumber: page.pageNumber,
          timestampSec: page.timestampSec,
          tokenCount: Math.round(currentWords.length * 1.3),
        });
        globalChunkIndex++;

        // Keep overlap
        const overlapWords = currentWords.slice(-chunkOverlap);
        currentWords = [...overlapWords, ...words];
        currentParagraphs = [overlapWords.join(" "), paragraph];
      } else {
        currentWords.push(...words);
        currentParagraphs.push(paragraph);
      }
    }

    if (currentWords.length > 0) {
      results.push({
        id: `chunk_${sourceId}_${globalChunkIndex}`,
        chunkIndex: globalChunkIndex,
        content: currentParagraphs.join("\n\n"),
        pageNumber: page.pageNumber,
        timestampSec: page.timestampSec,
        tokenCount: Math.round(currentWords.length * 1.3),
      });
      globalChunkIndex++;
    }
  }

  return results;
}
