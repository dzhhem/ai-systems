# cards

CLI that turns a list of new terms (foreign words, Git commands, TypeScript syntax, any glossary) into Anki flashcards: the term on the front, a definition, an example and, for foreign words, a Ukrainian translation on the back.

## Requirements

- Node.js 22.18 or newer (runs TypeScript directly, no build step)
- A Gemini API key, free at https://aistudio.google.com/apikey
- Anki, to import the result

## Setup

```
cd solution
pnpm install  # or: npm install
cp .env.example .env
```

Put the key into `.env` as `GEMINI_API_KEY=...`. Optional `GEMINI_MODEL` switches the model (default `gemini-flash-lite-latest`; e.g. `gemini-flash-latest` is slower but stronger).

## Run

From `solution/`:

```
pnpm cards  # or: npm run cards
```

The first run creates `solution/work/terms.txt`. Put the terms there, one per line (at most 50), save, run again.

1. The CLI asks for the topic (e.g. `English vocabulary`, `Git commands`) and the card language (Enter = English).
2. The cards are written to `solution/work/cards.txt`.
3. In Anki: `File -> Import`, pick the file, note type `Basic`. The separator and HTML mode are set by the file header.

`work/` holds only these temporary files and is not committed.

Every run appends a row to `evidence/log.csv` (date, topic, language, terms, model, seconds, tokens) and keeps a copy of the cards in `evidence/cards/<date>.txt`.
