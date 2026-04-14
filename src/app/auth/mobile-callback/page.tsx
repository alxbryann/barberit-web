"use client";

import { useEffect, useState } from "react";

/**
 * Callback HTTPS para OAuth desde la app móvil (Expo).
 * Supabase redirige aquí con #access_token=… o ?code=…; el WebBrowser de la app
 * debe recibir esta misma URL y cerrar. Esta página además intenta abrir el
 * esquema nativo como respaldo.
 */
export default function MobileOAuthCallbackPage() {
  const [note, setNote] = useState("Volviendo a la app…");

  useEffect(() => {
    const hash = window.location.hash || "";
    const search = window.location.search || "";
    const tail = hash || search;

    if (tail) {
      const deep = `barberit://auth/callback${tail}`;
      setNote("Abriendo Barber.it…");
      window.location.replace(deep);
      return;
    }

    setNote("No hay datos de sesión. Cierra esta pestaña y vuelve a la app.");
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--black, #080808)",
        color: "var(--white, #f0f0f0)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        fontFamily: "system-ui, sans-serif",
        textAlign: "center",
      }}
    >
      <p style={{ fontSize: "0.9rem", color: "var(--gray-light, #999)" }}>
        {note}
      </p>
    </div>
  );
}
