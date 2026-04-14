"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, Scissors } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase";

type BarberRow = {
  id: string;
  slug: string;
  especialidades: string[];
  total_cortes: number;
  nombre_barberia: string | null;
  profiles: { nombre: string } | null;
  lat: number | null;
  lng: number | null;
};

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function initialsFromNombre(nombre: string, slug: string) {
  const parts = nombre.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  return slug.slice(0, 2).toUpperCase();
}

// Paletas de acento por índice — cada barbero tiene tono propio
const ACCENT_COLORS = [
  { bg: "#0d0d0d", line: "rgba(205,255,0,0.12)", dot: "var(--acid)" },
  { bg: "#0a0a0d", line: "rgba(120,120,255,0.10)", dot: "#7878ff" },
  { bg: "#0d0a0a", line: "rgba(255,80,80,0.10)", dot: "#ff5050" },
  { bg: "#0a0d0a", line: "rgba(0,220,140,0.10)", dot: "#00dc8c" },
  { bg: "#0d0d0a", line: "rgba(255,180,0,0.10)", dot: "#ffb400" },
  { bg: "#0a0a0a", line: "rgba(205,255,0,0.08)", dot: "var(--acid)" },
];

export default function CatalogoBarberosPage() {
  const [barbers, setBarbers] = useState<BarberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "denied" | "ok">("idle");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationStatus("ok");
      },
      () => setLocationStatus("denied")
    );
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoading(false);
      setFetchError("Tiempo de espera agotado. Recarga la página.");
    }, 8000);
    async function fetchBarbers() {
      try {
        const { data, error } = await supabase
          .from("barberos")
          .select("id, slug, especialidades, total_cortes, nombre_barberia, lat, lng, profiles(nombre)");
        clearTimeout(timeout);
        if (error) {
          console.error("[barberos fetch error]", error);
          setFetchError(error.message);
        } else if (data) {
          setBarbers(data as unknown as BarberRow[]);
        }
      } catch (err) {
        clearTimeout(timeout);
        console.error("[barberos fetch exception]", err);
        setFetchError(String(err));
      } finally {
        setLoading(false);
      }
    }
    fetchBarbers();
    return () => clearTimeout(timeout);
  }, []);

  const sortedBarbers = userCoords
    ? [...barbers].sort((a, b) => {
        const distA = a.lat != null && a.lng != null ? haversineKm(userCoords.lat, userCoords.lng, a.lat, a.lng) : Infinity;
        const distB = b.lat != null && b.lng != null ? haversineKm(userCoords.lat, userCoords.lng, b.lat, b.lng) : Infinity;
        return distA - distB;
      })
    : barbers;

  return (
    <>
      <Navbar />
      <main id="barberos" style={{ background: "var(--black)", minHeight: "100vh", paddingTop: "64px" }}>

        {/* ── HERO HEADER ── */}
        <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "3rem 2.5rem 0" }}>
          <Link
            href="/#reservar"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              fontFamily: "'Barlow Condensed', sans-serif",
              fontSize: "0.72rem",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "var(--gray-mid)",
              textDecoration: "none",
              marginBottom: "3rem",
              transition: "color 0.2s",
            }}
            className="back-link"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            Volver
          </Link>

          {/* Título editorial con línea decorativa */}
          <div style={{ position: "relative", marginBottom: "4rem" }}>
            {/* Número de barberos — decorativo */}
            <span
              style={{
                position: "absolute",
                top: "-1rem",
                right: 0,
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: "clamp(6rem, 14vw, 11rem)",
                color: "rgba(255,255,255,0.03)",
                lineHeight: 1,
                userSelect: "none",
                letterSpacing: "-0.02em",
              }}
            >
              {!loading ? String(barbers.length).padStart(2, "0") : "—"}
            </span>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "1.5rem" }}>
              {/* Línea vertical acid */}
              <div style={{ width: "3px", height: "100%", minHeight: "6rem", background: "var(--acid)", flexShrink: 0, marginTop: "0.4rem" }} />
              <div>
                <span
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontWeight: 600,
                    fontSize: "0.7rem",
                    letterSpacing: "0.35em",
                    textTransform: "uppercase",
                    color: "var(--acid)",
                    display: "block",
                    marginBottom: "0.6rem",
                  }}
                >
                  Barber.it · Bogotá · 2025
                </span>
                <h1
                  style={{
                    fontFamily: "'Bebas Neue', sans-serif",
                    fontSize: "clamp(3rem, 7vw, 5.5rem)",
                    letterSpacing: "0.03em",
                    color: "var(--white)",
                    margin: "0 0 1rem",
                    lineHeight: 0.95,
                  }}
                >
                  Catálogo<br />
                  <span style={{ color: "var(--acid)" }}>de barberos</span>
                </h1>
                <p
                  style={{
                    fontFamily: "'Barlow', sans-serif",
                    fontWeight: 300,
                    fontSize: "0.9rem",
                    color: "var(--gray-light)",
                    margin: 0,
                    maxWidth: "360px",
                    lineHeight: 1.6,
                    letterSpacing: "0.01em",
                  }}
                >
                  Selecciona tu barbero, explora sus servicios y reserva en segundos.
                </p>

                {/* Badges de ubicación */}
                {locationStatus === "ok" && (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", marginTop: "1rem", background: "rgba(205,255,0,0.08)", border: "1px solid rgba(205,255,0,0.2)", padding: "0.3rem 0.7rem" }}>
                    <MapPin size={11} color="var(--acid)" />
                    <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 600, fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--acid)" }}>
                      Ordenados por cercanía
                    </span>
                  </div>
                )}
                {locationStatus === "denied" && (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", marginTop: "1rem" }}>
                    <MapPin size={11} color="var(--gray-mid)" />
                    <span style={{ fontFamily: "'Barlow', sans-serif", fontSize: "0.75rem", color: "var(--gray-mid)" }}>
                      Activa ubicación para ver los más cercanos
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Separador */}
          <div style={{ height: "1px", background: "linear-gradient(90deg, var(--acid) 0%, rgba(205,255,0,0.1) 40%, transparent 100%)", marginBottom: "3rem" }} />
        </div>

        {/* ── GRID ── */}
        <div
          style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 2.5rem 6rem" }}
        >
          {loading && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "6rem 0", gap: "1.5rem" }}>
              <div className="loader-scissors">
                <Scissors size={28} color="var(--acid)" strokeWidth={1.5} />
              </div>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: "0.25em", fontSize: "0.72rem", textTransform: "uppercase", color: "var(--gray-mid)" }}>
                Cargando barberos
              </span>
            </div>
          )}

          {!loading && (
            <div className="catalogo-grid">
              {sortedBarbers.map((b, index) => {
                const nombrePersona = b.profiles?.nombre?.trim() || b.slug.replace(/-/g, " ");
                const nombre = b.nombre_barberia?.trim() || nombrePersona;
                const specialty = b.especialidades?.length > 0 ? b.especialidades : ["Fade", "Diseños", "Barba"];
                const ini = initialsFromNombre(nombrePersona, b.slug);
                const accent = ACCENT_COLORS[index % ACCENT_COLORS.length];
                const isHov = hovered === b.id;
                const dist = userCoords && b.lat != null && b.lng != null
                  ? haversineKm(userCoords.lat, userCoords.lng, b.lat, b.lng)
                  : null;

                return (
                  <Link
                    key={b.id}
                    href={`/barbero/${b.slug}`}
                    style={{ textDecoration: "none", color: "inherit", display: "block" }}
                    onMouseEnter={() => setHovered(b.id)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <article
                      style={{
                        background: isHov ? "#111" : "#0c0c0c",
                        border: isHov ? `1px solid ${accent.dot}` : "1px solid rgba(255,255,255,0.05)",
                        transition: "border-color 0.3s, background 0.3s, transform 0.3s",
                        transform: isHov ? "translateY(-4px)" : "translateY(0)",
                        position: "relative",
                        overflow: "hidden",
                        cursor: "pointer",
                      }}
                    >
                      {/* Número de índice */}
                      <span
                        style={{
                          position: "absolute",
                          top: "1rem",
                          left: "1.1rem",
                          fontFamily: "'Bebas Neue', sans-serif",
                          fontSize: "0.75rem",
                          letterSpacing: "0.1em",
                          color: "rgba(255,255,255,0.18)",
                          zIndex: 2,
                        }}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      {/* Avatar area */}
                      <div
                        style={{
                          aspectRatio: "1/1",
                          background: accent.bg,
                          position: "relative",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                        }}
                      >
                        {/* Grid pattern */}
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            backgroundImage: `linear-gradient(${accent.line} 1px, transparent 1px), linear-gradient(90deg, ${accent.line} 1px, transparent 1px)`,
                            backgroundSize: "40px 40px",
                          }}
                        />

                        {/* Iniciales */}
                        <span
                          style={{
                            fontFamily: "'Bebas Neue', sans-serif",
                            fontSize: "clamp(5rem, 10vw, 7rem)",
                            color: isHov ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.06)",
                            userSelect: "none",
                            position: "relative",
                            zIndex: 1,
                            transition: "color 0.3s",
                            letterSpacing: "0.05em",
                          }}
                        >
                          {ini}
                        </span>

                        {/* Punto de acento decorativo */}
                        <div
                          style={{
                            position: "absolute",
                            bottom: "1.2rem",
                            right: "1.2rem",
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            background: accent.dot,
                            opacity: isHov ? 1 : 0.4,
                            transition: "opacity 0.3s",
                          }}
                        />

                        {/* Badge distancia */}
                        {dist !== null && (
                          <div
                            style={{
                              position: "absolute",
                              bottom: "1rem",
                              left: "1rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.25rem",
                              background: "rgba(0,0,0,0.75)",
                              backdropFilter: "blur(4px)",
                              padding: "0.2rem 0.5rem",
                              border: "1px solid rgba(205,255,0,0.2)",
                            }}
                          >
                            <MapPin size={9} color="var(--acid)" />
                            <span
                              style={{
                                fontFamily: "'Barlow Condensed', sans-serif",
                                fontWeight: 700,
                                fontSize: "0.68rem",
                                letterSpacing: "0.08em",
                                color: "var(--acid)",
                              }}
                            >
                              {dist.toFixed(1)} km
                            </span>
                          </div>
                        )}

                        {/* Badge cortes */}
                        {b.total_cortes > 0 && (
                          <div
                            style={{
                              position: "absolute",
                              top: "1rem",
                              right: "1rem",
                              background: "var(--acid)",
                              padding: "0.15rem 0.45rem",
                            }}
                          >
                            <span
                              style={{
                                fontFamily: "'Barlow Condensed', sans-serif",
                                fontWeight: 700,
                                fontSize: "0.68rem",
                                letterSpacing: "0.08em",
                                color: "var(--black)",
                              }}
                            >
                              {b.total_cortes.toLocaleString()} cortes
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div style={{ padding: "1.25rem 1.4rem 1.5rem" }}>
                        {/* Nombre */}
                        <h2
                          style={{
                            fontFamily: "'Bebas Neue', sans-serif",
                            fontSize: "1.45rem",
                            letterSpacing: "0.04em",
                            color: isHov ? accent.dot : "var(--white)",
                            margin: "0 0 0.6rem",
                            lineHeight: 1,
                            transition: "color 0.25s",
                            textTransform: "uppercase",
                          }}
                        >
                          {nombre}
                        </h2>

                        {/* Especialidades como pills */}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "1.25rem" }}>
                          {specialty.slice(0, 3).map((s: string) => (
                            <span
                              key={s}
                              style={{
                                fontFamily: "'Barlow Condensed', sans-serif",
                                fontWeight: 600,
                                fontSize: "0.63rem",
                                letterSpacing: "0.1em",
                                textTransform: "uppercase",
                                color: "var(--gray-mid)",
                                border: "1px solid rgba(255,255,255,0.08)",
                                padding: "0.15rem 0.5rem",
                              }}
                            >
                              {s}
                            </span>
                          ))}
                        </div>

                        {/* CTA */}
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            paddingTop: "1rem",
                            borderTop: "1px solid rgba(255,255,255,0.06)",
                          }}
                        >
                          <span
                            style={{
                              fontFamily: "'Barlow Condensed', sans-serif",
                              fontWeight: 700,
                              fontSize: "0.72rem",
                              letterSpacing: "0.2em",
                              textTransform: "uppercase",
                              color: isHov ? accent.dot : "var(--gray-mid)",
                              transition: "color 0.25s",
                            }}
                          >
                            Ver perfil
                          </span>
                          <div
                            style={{
                              width: "28px",
                              height: "28px",
                              border: `1px solid ${isHov ? accent.dot : "rgba(255,255,255,0.12)"}`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              transition: "border-color 0.25s, background 0.25s",
                              background: isHov ? accent.dot : "transparent",
                            }}
                          >
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                              <path d="M1 9L9 1M9 1H3M9 1V7" stroke={isHov ? "#000" : "currentColor"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </article>
                  </Link>
                );
              })}
            </div>
          )}

          {!loading && fetchError && (
            <div style={{ padding: "4rem", textAlign: "center", fontFamily: "'Barlow', sans-serif", color: "#ff5050", border: "1px solid rgba(255,80,80,0.2)" }}>
              Error: {fetchError}
            </div>
          )}

          {!loading && !fetchError && barbers.length === 0 && (
            <div style={{ padding: "4rem", textAlign: "center", border: "1px solid rgba(255,255,255,0.06)" }}>
              <Scissors size={32} color="var(--gray-mid)" strokeWidth={1} style={{ marginBottom: "1rem" }} />
              <p style={{ fontFamily: "'Barlow', sans-serif", color: "var(--gray-mid)", margin: "0 0 1rem" }}>
                Aún no hay barberos en la plataforma.
              </p>
              <Link href="/auth/registro" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: "0.75rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--acid)", textDecoration: "none", border: "1px solid var(--acid)", padding: "0.6rem 1.5rem" }}>
                Registrate como barbero
              </Link>
            </div>
          )}
        </div>

        <style>{`
          .catalogo-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 1rem;
          }
          .back-link:hover { color: var(--white) !important; }
          .loader-scissors {
            animation: spin-scissors 1.2s ease-in-out infinite;
          }
          @keyframes spin-scissors {
            0%, 100% { transform: rotate(0deg) scale(1); opacity: 0.6; }
            50% { transform: rotate(180deg) scale(1.1); opacity: 1; }
          }
          @media (max-width: 1100px) {
            .catalogo-grid { grid-template-columns: repeat(3, 1fr); }
          }
          @media (max-width: 768px) {
            .catalogo-grid { grid-template-columns: repeat(2, 1fr); gap: 0.75rem; }
          }
          @media (max-width: 480px) {
            .catalogo-grid { grid-template-columns: 1fr; }
          }
        `}</style>
      </main>
      <Footer />
    </>
  );
}
