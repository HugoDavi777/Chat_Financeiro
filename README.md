# Chat Financeiro — Gerenciador de Transações via Prompt

Aplicação demo em Next.js para registrar transações financeiras via prompt em Português (pt-BR). O usuário descreve operações em linguagem natural (ex.: "recebi salario de 2500,00" ou "comprei uma pizza de 47,00") e o app interpreta se é um ganho ou um gasto, extrai o valor e salva o registro.

---
## Principais funcionalidades
- Interpretador local (parser) em `src/lib/parseTransaction.js` para extrair tipo (ganho/gasto), valor, descrição e moeda;
- Rota server `/api/chat` em `src/app/api/chat/route.js` que combina parser local + (opcional) chamada ao Google GenAI (Gemini);
- UI com formulário de prompt (`src/components/form/Form.jsx`), exibição de transação detectada, lista de transações (`src/components/Transactions.jsx`) e gráfico mensal de ganhos vs gastos (`src/components/MonthlyChart.jsx`);
- Tratamento de erros de chave inválida e de cota (quota) com fallback para o parser local;
- Suporte a modo de desenvolvimento `USE_MOCK=true` ou `API=DUMMY` para testes sem chave real.

---

## Começando (Desenvolvimento local)

Requisitos:
- Node.js (versão compatível com o projeto)

Instalação:

```powershell
npm install
```

Variáveis de ambiente (crie `.env.local` na raiz):

```env
# Chave de API do Google GenAI (opcional)
API=your_google_genai_api_key_here

# Modo mock (opcional para desenvolvimento sem chave)
USE_MOCK=true
```

Rodando em desenvolvimento:

```powershell
npm run dev
# Abra http://localhost:3000
```

OBS: Se você estiver sem uma chave válida do Google GenAI, use `USE_MOCK=true` ou `API=DUMMY` para não depender do serviço externo (o parser local continuará funcionando normalmente).

---

## Como funciona (arquitetura simples)

- O `Form.jsx` envia o texto do prompt para `/api/chat` via POST.
- A rota `route.js` faz o parse local com `parsePromptToTransaction(prompt)` e, caso tenha `process.env.API` válida e não esteja em bloqueio de quota, também consulta o GenAI (modelo `gemini-2.5-flash`).
- A resposta da API contém `{ parsedTransaction, text }`. Se houver erro de quota, a resposta terá `quotaExceeded: true` e `parsedTransaction` será preenchido (fallback).
- Ao salvar uma transação, o cliente grava em `localStorage` (chave `transactions`) e dispara `window.dispatchEvent(new Event('transactionsUpdated'))` para atualizar o gráfico e a lista.

---

## Exemplos de prompts que funcionam bem
- "recebi salario de 2500,00" → Ganho R$2500,00
- "comprei uma pizza de 47,00" → Gasto R$47,00
- "paguei aluguel 800" → Gasto R$800,00

Dicas: use vírgula para separar centavos (`47,00`) ou pontos como separador de milhares (`1.234,56`).

---

## Tratamento de erros e comportamento especial

- **Chave inválida (API key inválida):** O servidor responde com erro claro, e o README mostra como gerar/validar a chave no Google Cloud. Certifique-se de remover aspas ao definir `API` em `.env` (ex.: `API=AIza...`).
- **Cota excedida (quota):** Se o Gemini retornar 429, a API devolve `quotaExceeded: true` e `retryAfterSeconds` (quando disponível). O app aplica um bloqueio temporário em memória para reduzir chamadas repetidas e permite que o usuário salve a transação detectada localmente.
- **Modo mock:** diferencie entre `USE_MOCK=true` (retorna respostas fictícias) e `API=DUMMY` (também ativa fallback sem chamada externa).

---

## Persistência
Atualmente as transações são salvas no `localStorage` do navegador. Para multi-dispositivo / backup, é recomendável adicionar persistência server-side (ex.: endpoint REST que grava num arquivo JSON ou DB). Posso implementar isso (GET/POST/DELETE) sob demanda.

---

## Próximas melhorias possíveis
- Detectar datas no parser ("ontem", "01/12/2025");
- Suportar múltiplas transações em um mesmo prompt;
- Classificação automática de categorias (alimentação, transporte, aluguel, etc.);
- Persistência server-side e autenticação por usuário;
- Melhorar UX do gráfico (seleção de mês, animações, export CSV).

---

## Localização do código (onde editar)
- Formulário & client: `src/components/form/Form.jsx`
- API route: `src/app/api/chat/route.js`
- Parser: `src/lib/parseTransaction.js`
- Histórico: `src/components/Transactions.jsx`
- Gráfico: `src/components/MonthlyChart.jsx`

---

## Contribuições
Pull requests são bem-vindos. Para mudanças maiores, abra uma issue descrevendo a proposta antes de implementar.

---
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Configurar a chave da API (Gemini / Google GenAI)

Para que o chat funcione, defina a variável de ambiente `API` com sua chave do Google GenAI (Gemini) em um arquivo `.env.local` na raiz do projeto:

```env
API=your_api_key_here
```

Se a variável `API` não estiver definida o servidor irá responder com um erro informando que a chave está ausente.

**DICA:** não coloque aspas nem espaços extras na atribuição (ex.: **correto**: `API=AIza...`, **incorreto**: `API ="AIza..."`). Se você já adicionou a chave com aspas, remova-as e reinicie o servidor.

## Modo de teste (mock)

Se você quiser testar a interface sem uma chave válida (ou sem configurar o Google Cloud), defina a variável de ambiente `USE_MOCK=true` ou use `API=DUMMY`. O servidor então retornará respostas fictícias para permitir o desenvolvimento local.

```env
USE_MOCK=true
# ou
API=DUMMY
```

## Segurança

- Não commite chaves de API em repositórios públicos. Se você já comitou uma chave (por exemplo em `.env`), **gere uma nova chave** no Google Cloud e **revogue** a antiga. Considere adicionar `.env` ou `.env.local` ao seu `.gitignore`.
- Para produção, utilize segredos gerenciados pelo provedor de hospedagem (Vercel, Netlify, etc.) em vez de arquivos `.env` no repositório.

## Erros de cota (quota) e comportamento do app

Se você receber erros do tipo "Quota exceeded" do Gemini/Google GenAI, o servidor agora tratará isso de forma mais amigável:

- Ao detectar uma cota excedida, a API retorna um fallback com o resultado do parser local (`parsedTransaction`) e um campo `quotaExceeded: true` e `retryAfterSeconds` indicando quando tentar novamente.
- Para evitar múltiplas chamadas falhando, a rota aplica um bloqueio temporário em memória (por exemplo, 60s ou o valor informado pela API) e retorna o fallback sem tentar novo chamado ao modelo durante esse período.
- No cliente, o formulário mostra uma mensagem clara e permite salvar a transação localmente mesmo quando a cota estiver excedida.

Se você depende de chamadas ao modelo em produção, considere:
- Habilitar faturamento / revisar limites do projeto no Google Cloud Console
- Usar modelos com menor custo ou limites maiores
- Implementar cache e reduzir chamadas desnecessárias
- Contatar suporte do Google para aumentar quotas se necessário

