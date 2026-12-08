import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Pencil, Upload, X } from "lucide-react";
import { api, parseJson, parseTone, type BrandKit, type BrandColors, type BrandFonts } from "../api";
import { Card, Zone, DialogTitle, SectionLabel, Chip, PrimaryButton, SecondaryButton, GhostButton, Field, TextInput, TextArea, EmptyState, Skeleton, Tooltip, iconButtonClass } from "../ui";

const DEFAULT_COLORS: Required<BrandColors> = { primary: "#1A202C", secondary: "#475569", accent: "#DD5164", background: "#F8F9FA" };
const DEFAULT_FONTS: Required<BrandFonts> = { heading: "Inter", body: "Inter" };
const SUGGESTED_VOICES = ["bold", "punchy", "playful", "direct", "warm", "premium", "technical", "minimal"];

type Draft = {
  id?: string;
  name: string;
  colors: Required<BrandColors>;
  palette: string[];
  fonts: Required<BrandFonts>;
  tone: string[];
  notes: string;
};

function emptyDraft(): Draft {
  return { name: "", colors: { ...DEFAULT_COLORS }, palette: [], fonts: { ...DEFAULT_FONTS }, tone: [], notes: "" };
}

function toDraft(k: BrandKit): Draft {
  const colors = parseJson<BrandColors & { palette?: string[] }>(k.colors, {});
  return {
    id: k.id,
    name: k.name,
    colors: { ...DEFAULT_COLORS, ...colors },
    palette: Array.isArray(colors.palette) ? colors.palette : [],
    fonts: { ...DEFAULT_FONTS, ...parseJson<BrandFonts>(k.fonts, {}) },
    tone: parseTone(k.tone),
    notes: k.notes,
  };
}

function VoiceChipsEditor({ tone, onChange }: { tone: string[]; onChange: (t: string[]) => void }) {
  const [input, setInput] = useState("");
  const add = (t: string) => {
    const v = t.trim().toLowerCase();
    if (v && !tone.includes(v)) onChange([...tone, v]);
    setInput("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {tone.map((t) => (
          <span key={t} className="inline-flex h-7 items-center gap-1 rounded-sm bg-sunken px-2 text-[0.8125rem]">
            {t}
            <button className="text-muted hover:text-danger" aria-label={`Remove ${t}`} onClick={() => onChange(tone.filter((x) => x !== t))}>
              <X size={11} />
            </button>
          </span>
        ))}
        <input
          className="h-7 w-28 rounded-sm bg-surface px-2 text-[0.8125rem] shadow-edge transition-shadow placeholder:text-faint focus:shadow-[inset_0_0_0_1px_var(--ring),0_0_0_3px_var(--ring-halo)] focus:outline-none"
          placeholder="add trait ⏎"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(input);
            }
          }}
          onBlur={() => input && add(input)}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {SUGGESTED_VOICES.filter((s) => !tone.includes(s)).map((s) => (
          <button key={s} className="text-[0.8125rem] text-muted hover:text-foreground" onClick={() => add(s)}>
            +{s}
          </button>
        ))}
      </div>
    </div>
  );
}

export function BrandKitsView() {
  const [kits, setKits] = useState<BrandKit[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const moodRef = useRef<HTMLInputElement>(null);
  const [moodBusy, setMoodBusy] = useState(false);

  const reload = () => api.listBrandKits().then(setKits).catch(() => setKits([]));
  useEffect(() => {
    reload();
  }, []);

  async function save() {
    if (!draft || !draft.name.trim()) return;
    setBusy(true);
    try {
      const body = {
        name: draft.name.trim(),
        colors: { ...draft.colors, palette: draft.palette },
        fonts: draft.fonts,
        tone: draft.tone,
        notes: draft.notes,
      };
      if (draft.id) await api.updateBrandKit(draft.id, body);
      else await api.createBrandKit(body);
      setDraft(null);
      reload();
    } finally {
      setBusy(false);
    }
  }

  async function uploadMood(kit: BrandKit, file: File) {
    setMoodBusy(true);
    try {
      await api.uploadMoodBoard(kit.id, file);
      reload();
    } finally {
      setMoodBusy(false);
    }
  }

  return (
    <div>
      <header className="h-10 px-4 border-b border-border bg-background flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-sm font-semibold">Brand kits</h1>
        <PrimaryButton onClick={() => setDraft(emptyDraft())}>
          <Plus size={14} /> New brand kit
        </PrimaryButton>
      </header>

      <div className="p-6 max-w-[1100px]">
        <p className="text-[13px] text-muted mb-4">
          Every generation reads from the product's brand kit — colors and fonts style the image stack, the voice steers the copy,
          the mood board pins the direction.
        </p>

        {kits && kits.length === 0 && !draft && (
          <EmptyState action={<SecondaryButton onClick={() => setDraft(emptyDraft())}><Plus size={14} /> Create your first kit</SecondaryButton>}>
            No brand kits yet. A kit is the voice and visual system your listings are generated with.
          </EmptyState>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          {kits === null &&
            [0, 1].map((i) => (
              <Card key={i}>
                <Zone first className="space-y-3">
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-2.5 w-64" />
                  <Skeleton className="h-2.5 w-52" />
                </Zone>
              </Card>
            ))}
          {(kits || []).map((k) => {
            const d = toDraft(k);
            const mood = parseJson<string[]>(k.mood_board_r2_keys, []);
            const swatches = [d.colors.primary, d.colors.secondary, d.colors.accent, d.colors.background, ...d.palette];
            return (
              <Card key={k.id}>
                <Zone first>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="card-title">{k.name}</h2>
                    <div className="flex gap-1">
                      <Tooltip label="Edit">
                        <button className={iconButtonClass} aria-label={`Edit ${k.name}`} onClick={() => setDraft(d)}>
                          <Pencil size={14} />
                        </button>
                      </Tooltip>
                      <Tooltip label="Delete">
                        <button
                          className={`${iconButtonClass} hover:bg-danger-tint! hover:text-danger!`}
                          aria-label={`Delete ${k.name}`}
                          onClick={async () => {
                            await api.deleteBrandKit(k.id);
                            reload();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                </Zone>

                <Zone className="grid grid-cols-2 gap-5">
                  <div>
                    <SectionLabel>Typography</SectionLabel>
                    <div className="text-[34px] leading-none font-bold" style={{ fontFamily: `'${d.fonts.heading}', sans-serif` }}>
                      Aa
                    </div>
                    <p className="mt-2 text-[13px] text-muted" style={{ fontFamily: `'${d.fonts.body}', sans-serif` }}>
                      The quick brown fox jumps.
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      Display + Body · {d.fonts.heading}
                      {d.fonts.body !== d.fonts.heading ? ` / ${d.fonts.body}` : ""}
                    </p>
                  </div>
                  <div>
                    <SectionLabel>Brand voice</SectionLabel>
                    {d.tone.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {d.tone.map((t) => (
                          <Chip key={t}>{t}</Chip>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted">No voice traits set.</p>
                    )}
                    <p className="mt-2 text-xs text-muted">Tone · locked</p>
                  </div>
                </Zone>

                <Zone className="grid grid-cols-2 gap-5">
                  <div>
                    <div className="mb-2 flex items-baseline justify-between">
                      <div className="section-label">Mood board</div>
                      <button
                        className="text-[0.8125rem] text-muted hover:text-foreground inline-flex items-center gap-1"
                        onClick={() => {
                          moodRef.current?.setAttribute("data-kit", k.id);
                          moodRef.current?.click();
                        }}
                      >
                        <Upload size={11} /> {moodBusy ? "…" : "pin"}
                      </button>
                    </div>
                    {mood.length ? (
                      <div className="grid grid-cols-3 gap-1.5">
                        {mood.map((m) => (
                          <div key={m} className="media-edge group aspect-square rounded-xs overflow-hidden">
                            <img src={`/api/uploads/${m}`} className="size-full object-cover" />
                            <button
                              aria-label="Remove from the mood board"
                              className="absolute top-0.5 right-0.5 z-10 size-4 rounded-full bg-surface/90 text-muted hover:text-danger items-center justify-center hidden group-hover:flex"
                              onClick={async () => {
                                await api.deleteMoodBoard(k.id, m);
                                reload();
                              }}
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted">Pin inspiration images.</p>
                    )}
                    <p className="mt-2 text-xs text-muted">Inspiration · pinned</p>
                  </div>
                  <div>
                    <SectionLabel>Brand colors</SectionLabel>
                    <div className="flex flex-wrap gap-2">
                      {swatches.map((c, i) => (
                        <div
                          key={`${c}${i}`}
                          className="size-9 rounded-full shadow-edge"
                          style={{ background: c }}
                          title={c}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-muted">Palette · hex</p>
                  </div>
                </Zone>
              </Card>
            );
          })}
        </div>
        <input
          ref={moodRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const kitId = moodRef.current?.getAttribute("data-kit");
            const kit = kits?.find((x) => x.id === kitId);
            const f = e.target.files?.[0];
            if (kit && f) uploadMood(kit, f);
            e.target.value = "";
          }}
        />
      </div>

      {/* Editor */}
      {draft && (
        <div className="fixed inset-0 bg-black/40 z-20 flex items-center justify-center p-4" onClick={() => !busy && setDraft(null)}>
          <div className="bg-surface rounded-lg shadow-float w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-border">
              <DialogTitle>{draft.id ? "Edit brand kit" : "New brand kit"}</DialogTitle>
              <Field label="Name">
                <TextInput
                  value={draft.name}
                  autoFocus
                  placeholder="Acme Home Goods"
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </Field>
            </div>
            <div className="p-5 border-b border-border">
              <h3 className="mb-3 text-sm font-semibold">Colors</h3>
              <div className="grid grid-cols-2 gap-3">
                {(["primary", "secondary", "accent", "background"] as const).map((c) => (
                  <Field key={c} label={c[0].toUpperCase() + c.slice(1)}>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={draft.colors[c]}
                        onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors, [c]: e.target.value } })}
                        className="h-8 w-10 shrink-0 cursor-pointer rounded-sm bg-surface p-1 shadow-edge"
                      />
                      <TextInput
                        value={draft.colors[c]}
                        onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors, [c]: e.target.value } })}
                      />
                    </div>
                  </Field>
                ))}
              </div>
              <div className="mt-3">
                <Field label="Extra palette (optional)">
                  <div className="flex flex-wrap items-center gap-2">
                    {draft.palette.map((c, i) => (
                      <span key={`${c}${i}`} className="relative group">
                        <span className="block size-8 rounded-full shadow-edge" style={{ background: c }} title={c} />
                        <button
                          aria-label={`Remove ${c}`}
                          className="absolute -top-1 -right-1 size-4 rounded-full bg-surface shadow-raised text-muted hover:text-danger items-center justify-center hidden group-hover:flex"
                          onClick={() => setDraft({ ...draft, palette: draft.palette.filter((_, j) => j !== i) })}
                        >
                          <X size={9} />
                        </button>
                      </span>
                    ))}
                    <input
                      type="color"
                      className="h-8 w-9 cursor-pointer rounded-sm bg-surface p-1 shadow-edge"
                      title="Add a palette color"
                      onChange={(e) => setDraft({ ...draft, palette: [...draft.palette, e.target.value] })}
                    />
                  </div>
                </Field>
              </div>
            </div>
            <div className="p-5 border-b border-border">
              <h3 className="mb-3 text-sm font-semibold">Fonts (web-safe or Google Fonts)</h3>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Heading">
                  <TextInput
                    value={draft.fonts.heading}
                    placeholder="Poppins"
                    onChange={(e) => setDraft({ ...draft, fonts: { ...draft.fonts, heading: e.target.value } })}
                  />
                </Field>
                <Field label="Body">
                  <TextInput
                    value={draft.fonts.body}
                    placeholder="Inter"
                    onChange={(e) => setDraft({ ...draft, fonts: { ...draft.fonts, body: e.target.value } })}
                  />
                </Field>
              </div>
            </div>
            <div className="p-5">
              <div className="space-y-4">
                <Field label="Brand voice">
                  <VoiceChipsEditor tone={draft.tone} onChange={(tone) => setDraft({ ...draft, tone })} />
                </Field>
                <Field label="Notes">
                  <TextArea
                    rows={2}
                    value={draft.notes}
                    placeholder="Anything the copywriter should always respect."
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  />
                </Field>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <GhostButton onClick={() => setDraft(null)}>Cancel</GhostButton>
                <PrimaryButton busy={busy} disabled={!draft.name.trim()} onClick={save}>
                  {draft.id ? "Save changes" : "Create kit"}
                </PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
