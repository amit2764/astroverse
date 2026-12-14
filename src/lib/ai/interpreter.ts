import { z } from "zod";
import type { BirthChartResult } from "@/lib/astrology/types";

export const ReadingOutputSchema = z.object({
  headline: z.string().max(120),
  emotionalTone: z.string().max(500),
  careerAndFocus: z.string().max(500),
  loveAndConnection: z.string().max(500),
  disclaimer: z.string(),
});

export type ReadingOutput = z.infer<typeof ReadingOutputSchema>;

const DISCLAIMER =
  "AstroVerse readings are offered for spiritual reflection and entertainment, not as medical, financial, or scientific predictions.";

export async function generateDailyReading(
  chart: BirthChartResult,
  dateStr: string
): Promise<{ reading: ReadingOutput; provider: string; configured: boolean }> {
  const provider = process.env.LLM_PROVIDER || "groq";
  const apiKey =
    provider === "groq"
      ? process.env.GROQ_API_KEY
      : process.env.GEMINI_API_KEY;

  // Deterministic, chart-grounded fallback when external LLM key is not yet configured
  if (!apiKey) {
    return {
      provider: "unconfigured",
      configured: false,
      reading: {
        headline: `${chart.sunSign} Sun • ${chart.moonSign} Moon (${chart.system === "vedic" ? "Vedic Sidereal" : "Western Tropical"})`,
        emotionalTone: `With your Moon in ${chart.moonSign}, today (${dateStr}) invites steady emotional awareness and unhurried reflection.`,
        careerAndFocus: `Channel your ${chart.sunSign} Sun into one clear priority. Keep communication concise and grounded.`,
        loveAndConnection: `Lead with curiosity rather than assumptions. Small, consistent gestures carry more weight than grand promises.`,
        disclaimer: DISCLAIMER,
      },
    };
  }

  const prompt = [
    `You are AstroVerse, an editorial astrology interpreter.`,
    `STRICT RULES: Never fabricate planetary placements. Use ONLY the verified chart data below.`,
    `Never make medical diagnoses, guarantee financial outcomes, or predict death.`,
    `System: ${chart.system} (${chart.ayanamsa ?? "tropical"}).`,
    `Sun: ${chart.sunSign}, Moon: ${chart.moonSign}, Ascendant: ${chart.ascendantSign ?? "Unknown"}.`,
    `Date: ${dateStr}.`,
    `Return JSON matching { headline, emotionalTone, careerAndFocus, loveAndConnection, disclaimer }.`,
  ].join("\n");

  if (provider === "groq") {
    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are AstroVerse, an editorial astrology interpreter. Always respond with valid JSON.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        max_tokens: 500,
        temperature: 0.7,
      }),
    });
    const data = await res.json();
    const rawText = data?.choices?.[0]?.message?.content ?? "{}";
    const parsed = ReadingOutputSchema.safeParse(JSON.parse(rawText));
    if (parsed.success) {
      return { reading: parsed.data, provider: "groq", configured: true };
    }
  }

  if (provider === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            maxOutputTokens: 500,
            temperature: 0.7,
          },
        }),
      }
    );
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = ReadingOutputSchema.safeParse(JSON.parse(rawText));
    if (parsed.success) {
      return { reading: parsed.data, provider: "gemini", configured: true };
    }
  }

  return {
    provider,
    configured: true,
    reading: {
      headline: `${chart.sunSign} Sun • ${chart.moonSign} Moon`,
      emotionalTone: `Your ${chart.moonSign} Moon highlights emotional clarity today.`,
      careerAndFocus: `Focus on steady progress aligned with your ${chart.sunSign} Sun.`,
      loveAndConnection: `Open, respectful dialogue strengthens your closest bonds.`,
      disclaimer: DISCLAIMER,
    },
  };
}
