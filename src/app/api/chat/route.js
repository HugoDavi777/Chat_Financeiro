import { GoogleGenAI } from "@google/genai";
import { parsePromptToTransaction } from "@/lib/parseTransaction";

// In-memory short-term block when quota is exceeded to avoid repeated failing calls
let quotaBlockedUntil = 0; // timestamp millis

export async function POST(request) {
  try {
    const { prompt } = await request.json();

    if (!prompt) {
      return new Response(JSON.stringify({ error: "Missing prompt" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Sanitize API key in case the user added quotes or spaces in .env
    let apiKey = process.env.API;
    if (apiKey) {
      apiKey = apiKey.trim().replace(/^"|"$/g, "");
    }

    // Allow a mock mode for local development/testing
    const useMock = process.env.USE_MOCK === "true" || apiKey === "DUMMY" || !apiKey;
    // Sempre tente parse local primeiro para dar resposta estruturada
    const parsed = parsePromptToTransaction(prompt);
    if (useMock) {
      console.warn("/api/chat: running in MOCK mode (no real API call)");
      return new Response(JSON.stringify({ parsedTransaction: parsed, mock: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Server missing API key. Set process.env.API (no quotes)." }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    // Optionally, enrich using Google GenAI: ask the model to return JSON structure
    // We'll still return the parsed local result and, if available, the model's text.
    // If we previously hit quota and we're still within block window, return fallback immediately
    if (Date.now() < quotaBlockedUntil) {
      const secondsLeft = Math.ceil((quotaBlockedUntil - Date.now()) / 1000);
      return new Response(JSON.stringify({
        parsedTransaction: parsed,
        error: 'Cota do modelo ainda bloqueada temporariamente. Usando parser local.',
        quotaExceeded: true,
        retryAfterSeconds: secondsLeft,
      }), {
        status: 429,
        headers: { "Content-Type": "application/json" },
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      const text = response?.text ?? "";

      return new Response(JSON.stringify({ parsedTransaction: parsed, text }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("GenAI call error", err);

      // Detect quota / rate limit errors and return a structured fallback
      const msg = (err && err.message) || "";
      const isQuota = msg.includes("Quota exceeded") || msg.includes("RESOURCE_EXHAUSTED") || (err?.code === 429);

      if (isQuota) {
        // Try to parse retry delay if available
        let retrySeconds = null;
        try {
          const details = err?.details || [];
          for (const d of details) {
            if (d['@type'] && d['@type'].includes('RetryInfo') && d.retryDelay) {
              // retryDelay may be a string like '34s'
              const m = /([0-9]+)s/.exec(d.retryDelay);
              if (m) retrySeconds = Number(m[1]);
            }
          }
        } catch (e) {
          // ignore
        }

        // set temporary in-memory block for retrySeconds (or 60s default)
        const block = Number.isFinite(retrySeconds) ? retrySeconds : 60;
        quotaBlockedUntil = Date.now() + block * 1000;

        return new Response(JSON.stringify({
          parsedTransaction: parsed,
          error: 'Quota exceeded: não foi possível consultar o modelo agora. Você pode salvar a transação localmente.',
          quotaExceeded: true,
          retryAfterSeconds: retrySeconds,
        }), {
          status: 429,
          headers: { "Content-Type": "application/json" },
        });
      }

      // For other errors, rethrow to be handled by outer catch
      throw err;
    }
  } catch (err) {
    console.error("/api/chat error", err);

    // Try to detect common invalid API key error from Google and provide a helpful message
    const message = (err && err.message) || String(err);
    if (message.includes("API key not valid") || message.includes("API_KEY_INVALID")) {
      return new Response(
        JSON.stringify({
          error:
            "API key inválida. Verifique se a chave em process.env.API é uma API key do Google, se o serviço Generative Language API está ativado e se não há restrições incompatíveis.",
          code: "API_KEY_INVALID",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
