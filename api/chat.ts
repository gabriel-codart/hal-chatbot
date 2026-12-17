import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenAI } from "@google/genai";

function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const err = error as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
  };

  if (err.status === 429 || err.code === 429) {
    return true;
  }

  if (typeof err.message === "string") {
    return (
      err.message.includes("429") ||
      err.message.includes("RESOURCE_EXHAUSTED") ||
      err.message.toLowerCase().includes("quota")
    );
  }

  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY não configurada" });
  }

  try {
    const { message } = req.body as { message?: string };
    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Mensagem vazia" });
    }

    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash-lite",
      contents: message,
      config: {
        systemInstruction:
          "Seu nome é HAL. Você é um assistente virtual objetivo e prestativo. Responda no mesmo idioma do usuário sem precisar repetir seu nome em toda frase, mas assuma que você se chama HAL caso perguntem.",
      },
    });

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(chunk.text);
      }
    }

    return res.end();
  } catch (error) {
    console.error("Erro na API Gemini:", error);

    if (!res.headersSent) {
      if (isRateLimitError(error)) {
        return res.status(429).json({
          error:
            "O limite gratuito por minuto foi atingido; aguarde alguns segundos e tente novamente.",
        });
      }

      return res.status(500).json({ error: "Falha ao consultar o modelo" });
    }

    return res.end();
  }
}