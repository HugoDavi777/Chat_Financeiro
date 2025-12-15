"use client";
import { useEffect, useState } from "react";

export default function Transactions() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    function load() {
      const raw = localStorage.getItem("transactions");
      if (raw) {
        try {
          setItems(JSON.parse(raw));
        } catch (e) {
          setItems([]);
        }
      } else {
        setItems([]);
      }
    }

    load();
    // Update when other components save or storage changes
    window.addEventListener('transactionsUpdated', load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener('transactionsUpdated', load);
      window.removeEventListener('storage', load);
    };
  }, []);

  function remove(index) {
    const copy = [...items];
    copy.splice(index, 1);
    setItems(copy);
    localStorage.setItem("transactions", JSON.stringify(copy));
  }

  const total = items.reduce((acc, it) => {
    if (!it?.amount) return acc;
    return it.type === "income" ? acc + it.amount : acc - it.amount;
  }, 0);

  return (
    <div className="transactions">
      <h3>Transações</h3>
      <p>Total: R$ {total.toFixed(2)}</p>
      <ul>
        {items.map((it, idx) => (
          <li key={idx} style={{ marginBottom: 10, borderBottom: '1px solid #eee', paddingBottom: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{it.type === "income" ? "+" : "-"} R$ {it.amount?.toFixed(2) ?? "0.00"}</strong>
              <small>{it.date ? new Date(it.date).toLocaleString('pt-BR') : ''}</small>
            </div>
            <div style={{ color: '#555' }}>{it.description}</div>
            <button onClick={() => remove(idx)}>Remover</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
