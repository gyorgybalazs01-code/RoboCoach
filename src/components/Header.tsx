import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useT, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Briefcase, LogOut } from "lucide-react";

export function Header() {
  const { t, locale, setLocale } = useT();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const switchLocale = (l: Locale) => setLocale(l);

  const onSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border/60 bg-background/85 backdrop-blur">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:flex sm:justify-between">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Briefcase className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold leading-tight">{t("appName")}</div>
            <div className="hidden truncate text-xs text-muted-foreground sm:block">{t("tagline")}</div>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-border bg-card p-0.5 text-xs font-medium">
            <button
              onClick={() => switchLocale("hu")}
              className={`rounded-full px-2.5 py-1 transition ${locale === "hu" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              aria-pressed={locale === "hu"}
            >
              HU
            </button>
            <button
              onClick={() => switchLocale("en")}
              className={`rounded-full px-2.5 py-1 transition ${locale === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              aria-pressed={locale === "en"}
            >
              EN
            </button>
          </div>
          {email && path !== "/auth" ? (
            <Button variant="ghost" size="sm" onClick={onSignOut} className="gap-1.5">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t("signOut")}</span>
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
