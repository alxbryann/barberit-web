"use client";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { normalizeAppRedirectPath } from "@/lib/auth-redirect";
import { Scissors } from "lucide-react";

function parseSignupRole(raw: string | null): "cliente" | "barbero" | null {
  if (raw === "cliente" || raw === "barbero") return raw;
  return null;
}

function AuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = normalizeAppRedirectPath(searchParams.get("redirect"));
  // signupRole viene de localStorage (PKCE reemplaza query params con ?code=xxx)
  const signupRole = parseSignupRole(
    typeof window !== "undefined" ? localStorage.getItem("signup_role") : null
  );

  useEffect(() => {
    localStorage.removeItem("signup_role");
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        router.push("/auth/login");
        return;
      }

      const userId = session.user.id;
      const meta = session.user.user_metadata;
      const nombreGoogle = meta.full_name ?? meta.name ?? "";

      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("role, telefono")
        .eq("id", userId)
        .maybeSingle();

      const wantsBarbero = signupRole === "barbero";
      const isOAuthProvider = session.user.app_metadata?.provider === "google";

      function pushCompletarPerfil(role: "cliente" | "barbero") {
        const params = new URLSearchParams({ nombre: nombreGoogle, role });
        if (redirectTo !== "/") params.set("redirect", redirectTo);
        router.push(`/auth/completar-perfil?${params.toString()}`);
      }

      if (existingProfile) {
        if (existingProfile.role === "barbero") {
          const { data: barbero } = await supabase
            .from("barberos")
            .select("slug")
            .eq("id", userId)
            .maybeSingle();
          router.push(`/barbero/${barbero?.slug ?? userId}/panel`);
          return;
        }

        // Perfil creado por trigger de Supabase (OAuth): telefono null indica onboarding incompleto.
        // Siempre pasar por completar-perfil para que el usuario confirme su rol.
        const isIncomplete = isOAuthProvider && !existingProfile.telefono;
        if (isIncomplete) {
          const roleForForm = wantsBarbero ? "barbero" : "cliente";
          pushCompletarPerfil(roleForForm);
          return;
        }

        if (wantsBarbero) {
          pushCompletarPerfil("barbero");
          return;
        }
        router.push(redirectTo);
        return;
      }

      // Sin fila en profiles: elegir rol (desde registro con Google o por defecto cliente)
      const roleForForm = signupRole ?? "cliente";
      pushCompletarPerfil(roleForForm);
    });
  }, [router, redirectTo, signupRole]);

  return (
    <div style={{ background: "var(--black)", minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Scissors size={18} color="var(--acid)" />
        <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "1.6rem", letterSpacing: "0.1em", color: "var(--white)" }}>
          BARBER<span style={{ color: "var(--acid)" }}>.IT</span>
        </span>
      </div>
      <p style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "0.9rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gray-light)" }}>
        Verificando cuenta...
      </p>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <Suspense>
      <AuthCallbackInner />
    </Suspense>
  );
}
