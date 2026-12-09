/** Which model the agents run on, shown next to the form. Resolved on the server, so it ships in the HTML. */
export interface ModeInfo {
  mode: "ai" | "offline";
  provider: "groq" | "gemini" | null;
  model: string | null;
}

export default function ModeBadge({ mode }: { mode: ModeInfo }) {
  return mode.mode === "ai" ? (
    <span
      className="chip max-w-[60%] text-rise"
      title={`Agents run on ${mode.provider === "gemini" ? "Google Gemini" : "Groq"}: ${mode.model}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rise" aria-hidden />{" "}
      <span className="truncate">
        {mode.provider === "gemini" ? "Gemini" : "Groq"} · {mode.model}
      </span>
    </span>
  ) : (
    <span className="chip text-amber" title="No model key configured: rule-based agents are used">
      Offline agents
    </span>
  );
}
