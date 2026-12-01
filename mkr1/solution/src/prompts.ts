import { z } from "zod";

export const cardsSchema = z.object({
  cards: z
    .array(
      z.object({
        definition: z.string().min(1),
        example: z.string().min(1),
        translation: z.string(),
      }),
    )
    .min(1),
});

export type Card = z.infer<typeof cardsSchema>["cards"][number];

const EXAMPLES = [
  {
    topic: "English vocabulary",
    language: "Ukrainian",
    term: "cumbersome",
    card: {
      definition:
        "adjective. Незручний або складний у використанні через великий розмір, вагу або неефективність.",
      example: "cumbersome equipment / cumbersome bureaucracy",
      translation: "громіздкий, обтяжливий, неповороткий",
    },
  },
  {
    topic: "Geography",
    language: "Ukrainian",
    term: "фйорд",
    card: {
      definition:
        "іменник. Вузька, довга й глибока морська затока зі стрімкими скелястими берегами, утворена льодовиком.",
      example: "Найвідоміші фйорди розташовані на узбережжі Норвегії.",
      translation: "",
    },
  },
  {
    topic: "Medicine",
    language: "Ukrainian",
    term: "тахікардія",
    card: {
      definition:
        "іменник. Прискорене серцебиття, понад 100 ударів за хвилину в стані спокою.",
      example: "Після третьої чашки кави в нього почалася тахікардія.",
      translation: "",
    },
  },
];

export const CARDS_SYSTEM = [
  "You write the back side of flashcards for spaced repetition (Anki).",
  "You get a topic, a card language and a numbered list of terms. Return exactly one card per term, in the same order.",
  "definition: short and precise, at most 2 sentences, in the card language. If the term has several common meanings, give up to 3, numbered. Start with the part of speech for words and phrases.",
  "example: one short realistic usage example. For commands and code give a real command or code line.",
  "translation: a translation of the term into Ukrainian only when the term is a natural-language word or phrase in another language. Empty string for commands, code and technical terms.",
  "If you are not sure what a term means, say so in the definition instead of inventing one.",
  "Examples of good cards, follow their style for any topic:",
  ...EXAMPLES.map((e) => JSON.stringify(e)),
].join("\n");

export function buildCardsPrompt(
  topic: string,
  language: string,
  terms: string[],
): string {
  const list = terms.map((term, i) => `${i + 1}. ${term}`).join("\n");
  return `Topic: ${topic}\nCard language: ${language}\nTerms:\n${list}`;
}
