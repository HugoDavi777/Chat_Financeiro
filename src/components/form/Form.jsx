"use client";
import "./Form.css";

import { useState } from "react";
import Transactions from "@/components/Transactions";
import MonthlyChart from "@/components/MonthlyChart";

export default function Form() {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [parsed, setParsed] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setResponse("");
    setError(null);

    if (!prompt.trim()) {
      setError("Por favor escreva um prompt.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();

      if (!res.ok) {
        // If quota exceeded, let user know but allow saving parsed transaction
        if (res.status === 429 && data?.quotaExceeded) {
          const retryMsg = data.retryAfterSeconds ? ` Tente novamente em ~${data.retryAfterSeconds}s.` : "";
          setError((data.error || "Cota do modelo excedida. Usando parser local.") + retryMsg);
          if (data.parsedTransaction) setParsed(data.parsedTransaction);
        } else {
          setError(data?.error || "Erro no servidor");
        }
      } else {
        setResponse(data.text || "");
        // Prefer parsedTransaction if present
        if (data.parsedTransaction) setParsed(data.parsedTransaction);
      }
    } catch (err) {
      console.error(err);
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form className="form-container" onSubmit={handleSubmit}>
        <label htmlFor="prompt">Prompt:</label>
        <textarea
          rows="5"
          cols="50"
          name="prompt"
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        ></textarea>
        <input type="submit" value={loading ? "Enviando..." : "Enviar"} disabled={loading} />
      </form>

      {error && <p className="error">⚠️ {error}</p>}

      {parsed ? (
        <div className="parsed">
          <h3>Transação detectada</h3>
          <p>
            Tipo: <strong>{parsed.type === 'income' ? 'Ganho' : parsed.type === 'expense' ? 'Gasto' : 'Não identificado'}</strong>
          </p>
          <p>Valor: <strong>{parsed.amount ?? parsed.rawAmount ?? "não detectado"}</strong></p>
          <p>Descrição: {parsed.description}</p>
          {/* Mostrar botão salvar apenas se é ganho ou gasto e o valor é válido */}
          { (parsed.type === 'income' || parsed.type === 'expense') && (
            <button
              onClick={() => {
                setError(null);
              // Validar antes de salvar
              let numeric = Number(parsed?.amount);
              if (!Number.isFinite(numeric)) {
                // tentar derivar do rawAmount (fallback)
                let ra = parsed?.rawAmount || "";
                ra = ra.replace(/\s/g, "").replace(/\.(?=\d{3})/g, "").replace(/,/g, ".");
                ra = ra.replace(/[^0-9.\-]/g, "");
                numeric = Number(ra);
              }

                if (!Number.isFinite(numeric) || numeric <= 0) {
                  setError(
                    "Não foi possível detectar um valor numérico válido maior que zero. Tente usar um formato como 47,00 ou 1.234,56."
                  );
                  return;
                }

                // Validar tipo (não salvar se tipo desconhecido)
                if (!(parsed.type === 'income' || parsed.type === 'expense')) {
                  setError('O texto não representa uma transação (ganho ou gasto).');
                  return;
                }

              // Salvar em localStorage com data e valor numérico
              const existing = JSON.parse(localStorage.getItem("transactions") || "[]");
              const toSave = {
                ...parsed,
                amount: Number(numeric),
                date: new Date().toISOString(),
              };
              existing.unshift(toSave);
              localStorage.setItem("transactions", JSON.stringify(existing));

              // notificar componentes (MonthlyChart) que dados mudaram
              try {
                window.dispatchEvent(new Event("transactionsUpdated"));
              } catch (e) {
                // ignore
              }

              // reset
              setPrompt("");
              setParsed(null);
              setResponse("");
            }}
          >
            Salvar transação
          </button>
          )}
          { !(parsed.type === 'income' || parsed.type === 'expense') && (
            <p style={{ color: '#666' }}>Nenhuma transação detectada que possa ser salva (ex.: se for uma pergunta comum, não é uma transação).</p>
          )}
        </div>
      ) : response ? (
        <div className="response">
          <h3>Resposta da IA:</h3>
          <p>{response}</p>
        </div>
      ) : null}

      <MonthlyChart />
      <Transactions />
    </div>
  );
}
