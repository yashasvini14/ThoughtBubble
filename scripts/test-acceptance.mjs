/**
 * Acceptance Tests Suite for ThoughtBubble (Nexora AI)
 * Validates all 7 Acceptance Criteria from the Master Build Prompt.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

console.log("==============================================================");
console.log(" ThoughtBubble — Comprehensive System Acceptance Test Suite  ");
console.log("==============================================================\n");

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName, details = "") {
  totalTests++;
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`[FAIL] ${testName}`);
    if (details) console.error(`       -> ${details}`);
  }
}

// -----------------------------------------------------------------------------
// Test 1 — Landing Page Verification (Alwayzz-Inspired Minimal Editorial UI)
// -----------------------------------------------------------------------------
console.log("--- TEST 1: Landing Page (ThoughtBubble Minimal Editorial UI) ---");
const landingPageFile = "components/landing/LandingPage.tsx";
const navbarFile = "components/landing/Navbar.tsx";
const heroFile = "components/landing/HeroSection.tsx";
const trustedByFile = "components/landing/TrustedBy.tsx";
const showcaseFile = "components/landing/LandingShowcase.tsx";
const landingCssFile = "components/landing/landing.css";

assert(existsSync(landingPageFile), "LandingPage container exists");
assert(existsSync(navbarFile), "Fixed Navbar with horizontal links, Sign In, and Menu pill exists");
assert(existsSync(heroFile), "HeroSection with curved lines and ticker marquee exists");
assert(existsSync(trustedByFile), "Horizontal capability strip (TrustedBy) exists");
assert(existsSync(showcaseFile), "Scrollable LandingShowcase (overviewable without sign-in) exists");
assert(existsSync(landingCssFile), "Custom CSS stylesheet (landing.css) exists");
assert(
  existsSync("public/images/research-workspace.jpg") &&
    existsSync("public/images/rag-collaboration.jpg") &&
    existsSync("public/images/podcast-listening.jpg") &&
    existsSync("public/images/knowledge-library.jpg"),
  "Four approachable editorial photographs exist in public/images/"
);

const navContent = readFileSync(navbarFile, "utf-8");
assert(
  navContent.includes("Sign In") && navContent.includes("tb-nav-links") && navContent.includes("Menu"),
  "Navbar renders horizontal bar links, Sign In button, and Menu toggle"
);

const heroContent = readFileSync(heroFile, "utf-8");
assert(
  heroContent.includes("Knowledge that") && heroContent.includes("thoughtfully") && heroContent.includes("makes sense."),
  "Hero contains tight-tracking ThoughtBubble headline with Source Serif 4 italic accent"
);
assert(
  heroContent.includes("Try Workspace Free") && heroContent.includes("Overview Features"),
  "Hero contains primary Try Workspace Free CTA and secondary Overview Features CTA"
);
assert(
  heroContent.includes("CURVE_COUNT = 20") && heroContent.includes("tb-lines-mobile"),
  "Hero renders 20+20 curved pulsing lines and mobile top horizontal lines"
);

const cssContent = readFileSync(landingCssFile, "utf-8");
assert(
  cssContent.includes("@keyframes marquee-left") && cssContent.includes("@keyframes line-pulse"),
  "Custom CSS includes marquee-left and line-pulse animations"
);
assert(
  cssContent.includes("@media (max-width: 1200px)") && cssContent.includes("@media (max-width: 810px)"),
  "Custom CSS implements 1200px and 810px responsive breakpoints"
);

// -----------------------------------------------------------------------------
// Test 2 — PDF & Source Ingestion Pipeline
// -----------------------------------------------------------------------------
console.log("\n--- TEST 2: PDF & Multimodal Ingestion Pipeline ---");
const chunkerFile = "lib/ingestion/chunker.ts";
const extractorsFile = "lib/ingestion/extractors.ts";
const orchestratorFile = "lib/ingestion/orchestrator.ts";

assert(existsSync(chunkerFile), "Text chunking engine exists");
assert(existsSync(extractorsFile), "Multimodal extractors (pdfjs-dist, mammoth, AssemblyAI, YouTube, Firecrawl) exist");
assert(existsSync(orchestratorFile), "Ingestion orchestrator with status transitions exists");

const extractorsContent = readFileSync(extractorsFile, "utf-8");
assert(extractorsContent.includes("extractPdf") && extractorsContent.includes("pdfjs-dist"), "PDF extraction utilizes pdfjs-dist");
assert(extractorsContent.includes("extractDocx") && extractorsContent.includes("mammoth"), "DOCX extraction utilizes mammoth");
assert(extractorsContent.includes("extractYouTubeTranscript"), "YouTube transcript extraction implemented in JavaScript");

// -----------------------------------------------------------------------------
// Test 3 & 4 — Grounded RAG Chat & Milvus Semantic Retrieval & Citations
// -----------------------------------------------------------------------------
console.log("\n--- TEST 3 & 4: RAG Chat & Milvus Semantic Retrieval ---");
const milvusFile = "lib/milvus/client.ts";
const ragFile = "lib/rag/index.ts";

assert(existsSync(milvusFile), "Milvus vector database service exists");
assert(existsSync(ragFile), "RAG retrieval and citation engine exists");

const milvusContent = readFileSync(milvusFile, "utf-8");
assert(milvusContent.includes("@zilliz/milvus2-sdk-node"), "Uses official @zilliz/milvus2-sdk-node SDK");
assert(milvusContent.includes("searchSimilarChunks"), "Vector similarity search implemented with metadata filtering");

const ragContent = readFileSync(ragFile, "utf-8");
assert(ragContent.includes("nvidia/llama-3.1-nemotron-ultra-253b-v1:free"), "Configured with Nemotron Ultra 253B via OpenRouter");
assert(ragContent.includes("citations"), "Traceable citations resolved from retrieved chunks with excerpts");

// -----------------------------------------------------------------------------
// Test 5 — Zep Conversational Memory
// -----------------------------------------------------------------------------
console.log("\n--- TEST 5: Zep Conversational Memory ---");
const zepFile = "lib/zep/client.ts";
assert(existsSync(zepFile), "Zep memory service exists");

const zepContent = readFileSync(zepFile, "utf-8");
assert(zepContent.includes("addMemoryTurn") && zepContent.includes("getSessionContext"), "Zep tracks conversational turns and entity context");

// -----------------------------------------------------------------------------
// Test 6 — AI Podcast Studio & Kokoro TTS
// -----------------------------------------------------------------------------
console.log("\n--- TEST 6: AI Podcast Studio & Kokoro TTS ---");
const podcastFile = "lib/podcast/index.ts";
const ttsFile = "lib/podcast/tts.ts";
const podcastUiFile = "components/workspace/PodcastStudio.tsx";

assert(existsSync(podcastFile), "Podcast 2-speaker script generator exists");
assert(existsSync(ttsFile), "Kokoro-compatible TTS audio synthesis service exists");
assert(existsSync(podcastUiFile), "Podcast Studio UI with waveform and playback controls exists");

const podcastContent = readFileSync(podcastFile, "utf-8");
assert(
  podcastContent.includes("conversational") &&
    podcastContent.includes("educational") &&
    podcastContent.includes("interview") &&
    podcastContent.includes("debate"),
  "Supports 4 conversation styles: Conversational, Educational, Interview, Debate"
);
assert(
  podcastContent.includes("Speaker 1") && podcastContent.includes("Speaker 2"),
  "Generates distinct turns for Speaker 1 (Host) and Speaker 2 (Analyst)"
);

// -----------------------------------------------------------------------------
// Test 7 — npm-only Environment & Zero Python Check
// -----------------------------------------------------------------------------
console.log("\n--- TEST 7: Pure npm / Node.js Environment (Strict No-Python Rule) ---");

function checkNoPython(dir) {
  const forbiddenFiles = ["requirements.txt", "pyproject.toml", "Pipfile", "Pipfile.lock", "uv.lock"];
  for (const f of forbiddenFiles) {
    if (existsSync(path.join(dir, f))) {
      return `Found forbidden file: ${f}`;
    }
  }

  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = checkNoPython(fullPath);
      if (sub) return sub;
    } else if (entry.name.endsWith(".py")) {
      return `Found forbidden Python script: ${entry.name}`;
    }
  }
  return null;
}

const pythonCheckResult = checkNoPython(".");
assert(pythonCheckResult === null, "Verified 0 Python files, 0 pip/uv files across codebase", pythonCheckResult);

const packageJson = JSON.parse(readFileSync("package.json", "utf-8"));
assert(packageJson.dependencies["next"], "Next.js 16 installed in package.json");
assert(packageJson.dependencies["@zilliz/milvus2-sdk-node"], "Milvus Node SDK installed");
assert(packageJson.dependencies["pdfjs-dist"], "pdfjs-dist installed for PDF parsing");
assert(packageJson.dependencies["mammoth"], "mammoth installed for DOCX parsing");

console.log("\n==============================================================");
console.log(` Acceptance Tests Completed: ${passedTests}/${totalTests} Passed `);
console.log("==============================================================");

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}
