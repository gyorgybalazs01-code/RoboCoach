import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Locale = "hu" | "en";

const dict = {
  hu: {
    appName: "Redditch Munka",
    tagline: "Helyi álláskereső, AI Coach-csal",
    signIn: "Bejelentkezés",
    signUp: "Regisztráció",
    signOut: "Kijelentkezés",
    email: "Email cím",
    password: "Jelszó",
    emailPh: "te@pelda.hu",
    passwordPh: "Legalább 6 karakter",
    needAccount: "Még nincs fiókod? Regisztrálj",
    haveAccount: "Van már fiókod? Jelentkezz be",
    welcome: "Üdv újra!",
    welcomeNew: "Indítsuk el az álláskeresést.",
    cvTitle: "Önéletrajz",
    cvDesc: "Tölts fel egy CV-t, hogy a Coach pontosabb tanácsot adjon. PDF vagy DOCX, max 5 MB.",
    cvUpload: "CV feltöltése",
    cvUploaded: "Feltöltve",
    cvReplace: "Cserélés",
    jobsTitle: "Friss állások Redditch környékéről",
    jobsDesc: "Összegyűjtve a helyi ügynökségektől és portáloktól.",
    apply: "Jelentkezés",
    coachTitle: "AI Work Coach",
    coachDesc: "Beszélgess velem természetesen — segítek CV-ben, interjúban, bérezésben.",
    coachIntro: "Szia! Itt vagyok, ha kell egy második szempár vagy egy kis bátorítás. Min dolgozzunk?",
    send: "Küldés",
    typing: "Gondolkodom…",
    chatPh: "Írj nekem bármit — vagy kérdezz rá egy állásra fent.",
    errAuth: "Hoppá, valami nem stimmelt. Próbáld újra.",
    loading: "Töltés…",
    posted: "Feladva",
    via: "Forrás",
    location: "Redditch",
  },
  en: {
    appName: "Redditch Jobs",
    tagline: "Local job search with an AI Coach",
    signIn: "Sign in",
    signUp: "Sign up",
    signOut: "Sign out",
    email: "Email",
    password: "Password",
    emailPh: "you@example.com",
    passwordPh: "At least 6 characters",
    needAccount: "No account yet? Sign up",
    haveAccount: "Already have an account? Sign in",
    welcome: "Welcome back!",
    welcomeNew: "Let's get your job search moving.",
    cvTitle: "Your CV",
    cvDesc: "Upload a CV so the Coach can tailor advice. PDF or DOCX, max 5 MB.",
    cvUpload: "Upload CV",
    cvUploaded: "Uploaded",
    cvReplace: "Replace",
    jobsTitle: "Latest jobs around Redditch",
    jobsDesc: "Aggregated from local agencies and portals.",
    apply: "Apply",
    coachTitle: "AI Work Coach",
    coachDesc: "Talk to me like a friend — I help with CVs, interviews, and pay.",
    coachIntro: "Hey, glad you're here. Whether you want a CV check or just need a nudge, I'm in. What's on your mind?",
    send: "Send",
    typing: "Thinking…",
    chatPh: "Tell me anything — or ask about a job above.",
    errAuth: "Hmm, that didn't work. Try again.",
    loading: "Loading…",
    posted: "Posted",
    via: "Via",
    location: "Redditch",
  },
} as const;

type Key = keyof (typeof dict)["hu"];

type Ctx = { locale: Locale; setLocale: (l: Locale) => void; t: (k: Key) => string };
const I18nCtx = createContext<Ctx | null>(null);

const KEY = "redditch_jobs_locale";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("hu");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(KEY) as Locale | null;
    if (saved === "hu" || saved === "en") setLocaleState(saved);
  }, []);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, l);
  };

  const t = (k: Key) => dict[locale][k];
  return <I18nCtx.Provider value={{ locale, setLocale, t }}>{children}</I18nCtx.Provider>;
}

export function useT() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error("useT outside I18nProvider");
  return ctx;
}
