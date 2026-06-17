import { useT } from "@/lib/i18n";
import { JOBS } from "@/lib/jobs-data";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, MapPin, Banknote, Clock } from "lucide-react";

export function JobsList() {
  const { t, locale } = useT();
  return (
    <section aria-labelledby="jobs-heading" className="space-y-3">
      <div>
        <h2 id="jobs-heading" className="text-xl font-semibold">{t("jobsTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("jobsDesc")}</p>
      </div>
      <ul className="grid grid-cols-1 gap-3">
        {JOBS.map((j) => (
          <li key={j.id}>
            <Card className="p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold leading-tight">{j.title[locale]}</h3>
                    <Badge variant="secondary" className="font-normal">{j.agency}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{j.area}</span>
                    <span className="inline-flex items-center gap-1"><Banknote className="h-3.5 w-3.5" />{j.pay}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{j.type[locale]}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {t("posted")}: {j.postedDaysAgo}d · {t("via")}: {j.agency}
                  </div>
                </div>
                <Button asChild size="sm" className="shrink-0">
                  <a href={j.url} target="_blank" rel="noreferrer noopener" className="gap-1.5">
                    {t("apply")} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
