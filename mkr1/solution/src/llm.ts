import {
  ApiError,
  GoogleGenAI,
  type GenerateContentResponse,
} from "@google/genai";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";

export const MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
const RETRY_DELAY_MS = 5000;

export interface LlmResult<T> {
  data: T;
  tokens: number;
}

async function generate(
  system: string,
  prompt: string,
  schema: z.ZodType,
  retry = true,
): Promise<GenerateContentResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set, see README");
  }

  try {
    return await new GoogleGenAI({ apiKey }).models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(schema),
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 503 && retry) {
      console.log("Model is overloaded, retrying in 5 s...");
      await sleep(RETRY_DELAY_MS);
      return generate(system, prompt, schema, false);
    }
    if (error.status === 503)
      throw new Error(
        `${MODEL} is overloaded, try again in a minute or set GEMINI_MODEL`,
      );
    if (error.status === 429)
      throw new Error(
        `Request limit for ${MODEL} reached, try later or set GEMINI_MODEL`,
      );
    throw new Error(`Gemini API error ${error.status}`);
  }
}

export async function askJson<T extends z.ZodType>(
  system: string,
  prompt: string,
  schema: T,
): Promise<LlmResult<z.infer<T>>> {
  const response = await generate(system, prompt, schema);

  if (!response.text) {
    throw new Error("The model returned an empty answer");
  }

  let json: unknown;
  try {
    json = JSON.parse(response.text);
  } catch {
    throw new Error("The model did not answer with JSON");
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new Error(
      `The model answer does not match the schema: ${parsed.error.message}`,
    );
  }

  return {
    data: parsed.data,
    tokens: response.usageMetadata?.totalTokenCount ?? 0,
  };
}
