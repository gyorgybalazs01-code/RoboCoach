import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, FileText, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { analyzeCv } from "@/lib/coach.functions";

type CV = { id: string; file_name: string; file_size: number; file_path: string; created_at: string };

export function CVUpload() {
  const { t, locale } = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [cv, setCv] = useState<CV | null>(null);
  const [busy, setBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const runAnalyze = useServerFn(analyzeCv);

  const load = async () => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;
    const { data } = await supabase
      .from("cv_uploads")
      .select("id,file_name,file_size,file_path,created_at")
      .eq("user_id", user.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setCv(data ?? null);
  };

  useEffect(() => { load(); }, []);

  const onPick = () => inputRef.current?.click();

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Max 5 MB");
      return;
    }
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("No user");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${u.user.id}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage.from("cvs").upload(path, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data: inserted, error: insErr } = await supabase
        .from("cv_uploads")
        .insert({
          user_id: u.user.id,
          file_path: path,
          file_name: file.name,
          file_size: file.size,
        })
        .select("id")
        .single();
      if (insErr || !inserted) throw insErr ?? new Error("Insert failed");
      toast.success(t("cvUploaded"));
      await load();
      const cvId = inserted.id;
      setAnalyzing(true);
      runAnalyze({ data: { cvId, locale } })
        .then(() => {
          window.dispatchEvent(new CustomEvent("coach:refresh"));
          toast.success(locale === "hu" ? "A Coach üzent róla 💬" : "Coach left you a note 💬");
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : "Analyze failed";
          toast.error(
            msg === "RATE_LIMIT"
              ? locale === "hu" ? "Túl sok kérés — várj egy percet." : "Slow down — try again shortly."
              : msg === "CREDITS"
                ? locale === "hu" ? "Elfogytak az AI kreditek." : "AI credits exhausted."
                : msg,
          );
        })
        .finally(() => setAnalyzing(false));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:flex sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{t("cvTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("cvDesc")}</p>
          {cv ? (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
              <Check className="h-4 w-4 text-primary" />
              <FileText className="h-4 w-4" />
              <span className="truncate max-w-[200px]">{cv.file_name}</span>
              <span className="text-xs text-muted-foreground">{(cv.file_size / 1024).toFixed(0)} KB</span>
            </div>
          ) : null}
          {analyzing ? (
            <div className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              {locale === "hu" ? "A Coach éppen átnézi…" : "Coach is reading it…"}
            </div>
          ) : null}
        </div>
        <Button onClick={onPick} disabled={busy} className="shrink-0 gap-1.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {cv ? t("cvReplace") : t("cvUpload")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={onFile}
          className="hidden"
        />
      </div>
    </Card>
  );
}
