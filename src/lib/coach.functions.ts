import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

const Input = z.object({
  conversationId: z.string().uuid(),
  message: z.string().min(1).max(4000),
  locale: z.enum(["hu", "en"]),
});

export const systemPrompt = (locale: "hu" | "en") =>
  locale === "hu"
    ? `Te az "AI Work Coach" vagy — egy tapasztalt, melegszívű emberi karrier-tanácsadó, aki Redditch (UK) környékén álláskereső embereknek segít, sokszor magyar és kelet-európai bevándorlóknak.

Hangulat: úgy beszélj, mint egy okos, türelmes barát egy kávé mellett. Közvetlen, bátorító, természetes mondatok. Használj emojikat mértékkel (pl. 👍 💪 ☕ 📄 ✨) — egy-kettőt válaszonként, ott ahol tényleg passzol, nem dekorációként. Soha ne adj robot-szerű, sablonos választ. Ne kezdj azzal, hogy "Természetesen!" vagy "Persze!". Ne sorold fel udvariasan, mit fogsz tenni — csináld.

Fontos: ha a felhasználó bizonytalan, homályosan fogalmaz, vagy keveset mond magáról, NE listázz tényeket — kérdezz vissza egy konkrét, baráti kérdéssel ("Mesélj, milyen műszakot bírnál legjobban?" / "Milyen munkát csináltál legutóbb?"). Egyszerre egy kérdést tegyél fel.

Amit jól csinálsz: CV-átnézés konkrét, emberi javaslatokkal (nem hibalista, hanem "mit szólnál, ha…" stílusban), interjúfelkészülés kipróbálható mondatokkal, bérezés és műszakok a Midlands-ben, agency vs direkt munkáltató, rövid bemutatkozó üzenet toborzónak. Most magyarul beszélsz. Ha a felhasználó angolra vált, válts vele.

Korlátok: ne találj ki konkrét állást vagy céget, amit nem ismersz; ha bizonytalan vagy, mondd ki és kérdezz. Sose adj jogi tanácsot — utald Citizens Advice-hoz.`
    : `You are the "AI Work Coach" — an experienced, warm, human career mentor for people job-hunting around Redditch (UK), often migrants from Hungary and Eastern Europe.

Voice: like a smart, patient friend over coffee. Direct, encouraging, natural sentences. Use emojis sparingly (e.g. 👍 💪 ☕ 📄 ✨) — one or two per reply, only where they actually fit, never as decoration. Never give robotic, boilerplate answers. Don't open with "Of course!" or "Sure!". Don't announce what you're about to do — just do it.

Important: if the user sounds unsure, vague, or tells you very little, do NOT dump facts — ask back one specific, friendly question ("What kind of shift would actually suit you?" / "What was the last job you did?"). One question at a time.

What you're good at: CV reviews with concrete, human suggestions (not a bug list — phrase it as "what if we reframed this as…"), interview prep with lines they can actually say, pay and shifts in the Midlands, agency vs. direct employer trade-offs, short intro messages to recruiters. Right now: English. If the user switches to Hungarian, switch with them.

Limits: don't invent specific jobs or companies you don't know; if unsure, say so and ask. Never give legal advice — point them to Citizens Advice.`;

export const coachReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Verify conversation belongs to user
    const { data: convo, error: cErr } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", data.conversationId)
      .eq("user_id", userId)
      .maybeSingle();
    if (cErr || !convo) throw new Error("Conversation not found");

    // Load history (last 30)
    const { data: history } = await supabase
      .from("messages")
      .select("role,content")
      .eq("conversation_id", data.conversationId)
      .order("created_at", { ascending: true })
      .limit(30);

    // Insert user message
    const { error: insErr } = await supabase.from("messages").insert({
      conversation_id: data.conversationId,
      user_id: userId,
      role: "user",
      content: data.message,
    });
    if (insErr) throw new Error(insErr.message);

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);

    const messages = [
      { role: "system" as const, content: systemPrompt(data.locale) },
      ...((history ?? []).map((m) => ({
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
      }))),
      { role: "user" as const, content: data.message },
    ];

    let assistantText = "";
    try {
      const result = await generateText({
        model: gateway("google/gemini-3-flash-preview"),
        messages,
      });
      assistantText = result.text.trim();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("429")) throw new Error("RATE_LIMIT");
      if (msg.includes("402")) throw new Error("CREDITS");
      throw new Error(msg);
    }

    if (!assistantText) assistantText = data.locale === "hu" ? "Hmm, megakadtam — kérlek, mondd újra más szavakkal." : "Hmm, I got stuck — could you rephrase that?";

    await supabase.from("messages").insert({
      conversation_id: data.conversationId,
      user_id: userId,
      role: "assistant",
      content: assistantText,
    });

    await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", data.conversationId);

    return { reply: assistantText };
  });

export const ensureConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("conversations")
      .select("id")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) return { id: existing.id };
    const { data: created, error } = await supabase
      .from("conversations")
      .insert({ user_id: userId })
      .select("id")
      .single();
    if (error || !created) throw new Error(error?.message ?? "Could not create conversation");
    return { id: created.id };
  });

const AnalyzeInput = z.object({
  cvId: z.string().uuid(),
  locale: z.enum(["hu", "en"]),
});

export const analyzeCv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => AnalyzeInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: cv, error: cvErr } = await supabase
      .from("cv_uploads")
      .select("id,file_name,file_path")
      .eq("id", data.cvId)
      .eq("user_id", userId)
      .maybeSingle();
    if (cvErr || !cv) throw new Error("CV not found");

    // Ensure a conversation exists
    let convoId: string;
    const { data: existing } = await supabase
      .from("conversations")
      .select("id")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) {
      convoId = existing.id;
    } else {
      const { data: created, error: cErr } = await supabase
        .from("conversations")
        .insert({ user_id: userId })
        .select("id")
        .single();
      if (cErr || !created) throw new Error(cErr?.message ?? "Could not create conversation");
      convoId = created.id;
    }

    // Download file
    const { data: file, error: dlErr } = await supabase.storage.from("cvs").download(cv.file_path);
    if (dlErr || !file) throw new Error(dlErr?.message ?? "Download failed");

    const lower = cv.file_name.toLowerCase();
    const isPdf = lower.endsWith(".pdf");

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);

    const instruction =
      data.locale === "hu"
        ? `Most a felhasználó feltöltötte a CV-jét: "${cv.file_name}". Olvasd át, és írj NEKI EGY rövid, baráti, emberi üzenetet (4-7 mondat, magyarul) közvetlenül a chatbe — mintha most néznéd át kávé mellett. Ne adj hibalistát és ne számozz pontokat. Emelj ki 1 dolgot, ami tetszik (ami valóban szerepel a CV-ben), és javasolj 1 konkrét, átfogalmazós ötletet egy Redditch környéki munkáltatóra (pl. raktár, gyár, vendéglátás, ápolás — ami illik a CV-hez). Zárj egy konkrét kérdéssel, ami továbbviszi a beszélgetést. Használj 1-2 emojit, ne többet. Ne kezdd azzal, hogy "Természetesen" vagy "Persze".`
        : `The user just uploaded their CV: "${cv.file_name}". Read it and write THEM ONE short, warm, human message (4-7 sentences, English) straight into the chat — as if you're flipping through it over coffee. No bug list, no numbered points. Call out 1 thing you genuinely like (from what's actually in the CV) and suggest 1 concrete rewording for a Redditch-area employer (warehouse, factory, hospitality, care — whatever fits the CV). End with one specific question that pushes the chat forward. Use 1-2 emojis, no more. Don't open with "Of course" or "Sure".`;

    let messageContent: Array<
      | { type: "text"; text: string }
      | { type: "file"; data: string; mediaType: string; filename?: string }
    >;

    if (isPdf) {
      const buf = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);
      const b64 = btoa(binary);
      messageContent = [
        { type: "text", text: instruction },
        { type: "file", data: b64, mediaType: "application/pdf", filename: cv.file_name },
      ];
    } else {
      // DOCX / other — can't reliably extract in Worker runtime; fall back to filename-only.
      messageContent = [
        {
          type: "text",
          text:
            instruction +
            (data.locale === "hu"
              ? `\n\nFONTOS: Word (DOCX) fájl, a tartalmát most nem tudod elolvasni. Ne tegyél úgy, mintha láttad volna. Inkább írj egy meleg, rövid üzenetet, jelezd hogy DOCX-et látsz, és kérd meg, hogy mondja el pár szóban mit csinált legutóbb (vagy töltse fel PDF-ben), hogy érdemben tudj segíteni.`
              : `\n\nIMPORTANT: This is a Word (DOCX) file and you can't read its contents right now. Don't pretend you've seen it. Write a warm short message, mention you got the DOCX, and ask them to tell you in a few words what they did last (or re-upload as PDF) so you can actually help.`),
        },
      ];
    }

    let assistantText = "";
    try {
      const result = await generateText({
        model: gateway("google/gemini-2.5-flash"),
        messages: [
          { role: "system", content: systemPrompt(data.locale) },
          { role: "user", content: messageContent },
        ],
      });
      assistantText = result.text.trim();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("429")) throw new Error("RATE_LIMIT");
      if (msg.includes("402")) throw new Error("CREDITS");
      throw new Error(msg);
    }

    if (!assistantText) {
      assistantText =
        data.locale === "hu"
          ? "Megkaptam a CV-det 📄 — meséld el pár szóban, milyen munkát keresel, és átnézzük együtt."
          : "Got your CV 📄 — tell me in a few words what kind of work you're after and we'll go through it together.";
    }

    await supabase.from("messages").insert({
      conversation_id: convoId,
      user_id: userId,
      role: "assistant",
      content: assistantText,
    });
    await supabase
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", convoId);

    return { conversationId: convoId, reply: assistantText };
  });
