
import { useState, useEffect } from "react";
import { supabase } from "../supabase";

export default function useAuth() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const [recovery, setRecovery] = useState(() =>
    sessionStorage.getItem("taskbloom-recovery") === "true" ||
    new URLSearchParams(window.location.hash.slice(1))
      .get("type") === "recovery"
  );

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {
        setSession(currentSession);

        if (event === "PASSWORD_RECOVERY") {
          sessionStorage.setItem("taskbloom-recovery", "true");
          setRecovery(true);
        }

        if (event === "SIGNED_OUT" || !currentSession) {
          sessionStorage.removeItem("taskbloom-recovery");
          setRecovery(false);
        }

        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  }

  return {
    session,
    user: session?.user ?? null,
    loading,
    recovery,
    logout,
  };
}
