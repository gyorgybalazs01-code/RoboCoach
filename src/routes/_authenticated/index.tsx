import { createFileRoute } from "@tanstack/react-router";
import { CVUpload } from "@/components/CVUpload";
import { JobsList } from "@/components/JobsList";
import { ChatWindow } from "@/components/ChatWindow";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Redditch Munka — Álláskereső + AI Coach" },
      { name: "description", content: "Helyi álláskereső Redditch környékéről, AI Work Coach segítséggel." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { t } = useT();
  return (
    <>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24">
        <section>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("welcome")}</h1>
          <p className="text-sm text-muted-foreground">{t("welcomeNew")}</p>
        </section>

        <CVUpload />
        <JobsList />
      </main>
      <ChatWindow />
    </>
  );
}
