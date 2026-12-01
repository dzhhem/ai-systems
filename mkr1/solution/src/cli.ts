import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";

import { askJson, MODEL } from "./llm.ts";
import {
  buildCardsPrompt,
  CARDS_SYSTEM,
  cardsSchema,
  type Card,
} from "./prompts.ts";

const MAX_TERMS = 50;
const WORK_DIR = resolve(import.meta.dirname, "../work");
const TERMS_FILE = join(WORK_DIR, "terms.txt");
const CARDS_FILE = join(WORK_DIR, "cards.txt");
const EVIDENCE_DIR = resolve(import.meta.dirname, "../../evidence");
const LOG_FILE = join(EVIDENCE_DIR, "log.csv");
const LOG_HEADER = "date,topic,language,terms,model,seconds,tokens\n";

// Anki зчитує файл як HTML, тому символ табуляції або розрив рядка всередині поля призведуть до розділення картки
function field(text: string) {
  return text
    .replace(/[\t\r\n]+/g, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .trim();
}

function cardLine(term: string, card: Card) {
  const back = [field(card.definition), `<i>${field(card.example)}</i>`];
  if (card.translation.trim()) back.push(field(card.translation));
  return `${field(term)}\t${back.join("<br>")}`;
}

function csvField(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

async function main() {
  await mkdir(WORK_DIR, { recursive: true });
  const text = existsSync(TERMS_FILE) ? await readFile(TERMS_FILE, "utf8") : "";
  const terms = [
    ...new Set(
      text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  ];

  if (terms.length === 0) {
    await writeFile(TERMS_FILE, "", { flag: "a" });
    console.log(
      `Put the terms into ${TERMS_FILE}, one per line, save it and run again`,
    );
    return;
  }
  if (terms.length > MAX_TERMS) {
    throw new Error(
      `${terms.length} terms is too many, keep it under ${MAX_TERMS}`,
    );
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let topic: string;
  let language: string;
  try {
    topic =
      (
        await rl.question("Topic (e.g. English vocabulary, Git commands): ")
      ).trim() || "general";
    language =
      (await rl.question("Card language (Enter = English): ")).trim() ||
      "English";
  } finally {
    rl.close();
  }

  console.log(`Making ${terms.length} cards with ${MODEL}...`);
  const startedAt = Date.now();
  const { data, tokens } = await askJson(
    CARDS_SYSTEM,
    buildCardsPrompt(topic, language, terms),
    cardsSchema,
  );

  if (data.cards.length !== terms.length) {
    throw new Error(
      `Got ${data.cards.length} cards for ${terms.length} terms, run again`,
    );
  }

  const lines = [
    "#separator:tab",
    "#html:true",
    ...terms.map((term, i) => cardLine(term, data.cards[i]!)),
  ];
  const content = lines.join("\n") + "\n";
  await writeFile(CARDS_FILE, content);

  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  const date = new Date().toISOString();

  await mkdir(join(EVIDENCE_DIR, "cards"), { recursive: true });
  await writeFile(
    join(
      EVIDENCE_DIR,
      "cards",
      `${date.replaceAll(":", "-").slice(0, 19)}.txt`,
    ),
    content,
  );

  if (!existsSync(LOG_FILE)) await writeFile(LOG_FILE, LOG_HEADER);
  const row = [date, topic, language, terms.length, MODEL, seconds, tokens];
  await appendFile(LOG_FILE, row.map(csvField).join(",") + "\n");

  console.log(
    `\n${terms.length} cards in ${seconds} s, ${tokens} tokens: ${CARDS_FILE}`,
  );
  console.log("Import in Anki: File -> Import, pick the file, note type Basic");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
