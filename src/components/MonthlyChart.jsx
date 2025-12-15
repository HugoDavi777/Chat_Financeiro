"use client";
import { useEffect, useState } from "react";

function formatCurrency(v) {
  return v?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) ?? "R$ 0,00";
}

export default function MonthlyChart() {
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [monthLabel, setMonthLabel] = useState("");

  useEffect(() => {
    function recompute() {
      const raw = localStorage.getItem("transactions") || "[]";
      let tx = [];
      try { tx = JSON.parse(raw); } catch (e) { tx = []; }

      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth(); // 0-11

      const filtered = tx.filter(t => {
        if (!t?.date) return false;
        const d = new Date(t.date);
        return d.getFullYear() === year && d.getMonth() === month;
      });

      const s = filtered.reduce((acc, it) => {
        if (!Number.isFinite(it?.amount)) return acc;
        if (it.type === "income") acc.income += Number(it.amount);
        else if (it.type === "expense") acc.expense += Number(it.amount);
        return acc;
      }, { income: 0, expense: 0 });

      setSummary(s);
      setMonthLabel(now.toLocaleString('pt-BR', { month: 'long', year: 'numeric' }));
    }

    recompute();
    window.addEventListener('transactionsUpdated', recompute);
    window.addEventListener('storage', recompute);
    return () => {
      window.removeEventListener('transactionsUpdated', recompute);
      window.removeEventListener('storage', recompute);
    };
  }, []);

  const max = Math.max(summary.income, summary.expense, 1);

  return (
    <div className="monthly-chart">
      <div className="monthly-chart-inner">
        <h3>Resumo do mês — {monthLabel}</h3>
        <div className="monthly-chart-bars" style={{ display: 'flex', gap: 24, alignItems: 'flex-end', height: 160 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            height: `${(summary.expense / max) * 140}px`,
            width: 80,
            background: '#ff6b6b',
            borderRadius: 6,
            marginBottom: 8,
            transition: 'height 300ms ease'
          }} />
          <div>Gastos</div>
          <div style={{ fontWeight: 700 }}>{formatCurrency(summary.expense)}</div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{
            height: `${(summary.income / max) * 140}px`,
            width: 80,
            background: '#4caf50',
            borderRadius: 6,
            marginBottom: 8,
            transition: 'height 300ms ease'
          }} />
          <div>Ganhos</div>
          <div style={{ fontWeight: 700 }}>{formatCurrency(summary.income)}</div>
        </div>
        </div>
      </div>
    </div>
  );
}
