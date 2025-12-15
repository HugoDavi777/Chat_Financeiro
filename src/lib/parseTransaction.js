// Parser simples para interpretar prompts em pt-BR e extrair transações
export function parsePromptToTransaction(prompt) {
  if (!prompt || typeof prompt !== "string") return null;

  const original = prompt.trim();
  const lower = original.toLowerCase();

  // Detectar valor (suporta 1.234,56 ou 1234.56 ou 47,00 ou 47)
  // Regex captura sequências de dígitos possivelmente com pontos/ vírgulas
  const numberRegex = /-?\d[\d\.,]*/g;
  const numbers = original.match(numberRegex) || [];

  let rawAmount = null;
  if (numbers.length > 0) {
    // Escolhe o número mais provável: o último número costuma ser o valor
    rawAmount = numbers[numbers.length - 1];
  }

  let amount = null;
  if (rawAmount) {
    // Normalizar: remover espaços
    let normalized = rawAmount.replace(/\s/g, "");
    // Se houver pontos como separador de milhares, remova todos os pontos
    // (por exemplo: 1.234.567,89 -> 1234567,89)
    normalized = normalized.replace(/\./g, "");
    // Trocar vírgula decimal por ponto (pt-BR -> JS)
    normalized = normalized.replace(/,/g, ".");
    // Remover quaisquer caracteres não numéricos restantes
    normalized = normalized.replace(/[^0-9.\-]/g, "");

    const n = Number(normalized);
    if (Number.isFinite(n)) amount = n;
  }

  // Detectar tipo por palavras-chave em pt-BR
  const incomeKeywords = ["recebi", "receber", "recebido", "salario", "salário", "ganhei", "ganho", "transferencia recebida", "bonus", "bônus", "pagaram"];
  const expenseKeywords = ["comprei", "comprei", "paguei", "gastei", "gasto", "compra", "debitou", "boleto", "cartão", "pizza", "uber", "gasolina", "aluguel", "conta", "mercado"];

  let type = "unknown";
  for (const kw of incomeKeywords) {
    if (lower.includes(kw)) {
      type = "income";
      break;
    }
  }
  if (type === "unknown") {
    for (const kw of expenseKeywords) {
      if (lower.includes(kw)) {
        type = "expense";
        break;
      }
    }
  }

  // Se houver palavras como 'recebi' mas também 'paguei', priorize conforme última palavra
  // (simples heurística: procurar posições)
  const idxIncome = Math.min(...incomeKeywords.map(k => { const i = lower.indexOf(k); return i === -1 ? Infinity : i; }));
  const idxExpense = Math.min(...expenseKeywords.map(k => { const i = lower.indexOf(k); return i === -1 ? Infinity : i; }));
  if (idxIncome < idxExpense) type = "income";
  else if (idxExpense < idxIncome) type = "expense";

  // Montar descrição: remove o valor detectado para ficar mais legível
  let description = original;
  if (rawAmount) description = description.replace(rawAmount, "").trim();

  // Tentar detectar a moeda (R$ ou BRL)
  let currency = null;
  if (/r\$|brl/i.test(original)) currency = "BRL";

  return {
    parsed: true,
    raw: original,
    type,
    amount,
    rawAmount,
    currency,
    description,
  };
}

export default parsePromptToTransaction;
