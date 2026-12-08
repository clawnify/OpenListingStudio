import { useEffect, useMemo, useState } from "react";
import {
  Square,
  Sofa,
  Replace,
  ListChecks,
  Scissors,
  Sparkles,
  Upload,
  Loader2,
  AlertTriangle,
  Download,
  CornerUpLeft,
  type LucideIcon,
} from "lucide-react";
import { api, assetUrl, parsePhotos, type Tool, type Asset, type Product, type Health } from "../api";
import { GhostButton, PrimaryButton, TextInput, Tooltip, primaryButtonClass, secondaryButtonClass, selectClass, viewSelectClass } from "../ui";

const ICONS: Record<string, LucideIcon> = {
  square: Square,
  sofa: Sofa,
  replace: Replace,
  "list-checks": ListChecks,
  scissors: Scissors,
  sparkles: Sparkles,
};

const CATEGORY_ORDER = ["listing", "lifestyle", "polish"] as const;
const CATEGORY_LABEL: Record<string, string> = {
  listing: "Listing images",
  lifestyle: "Lifestyle",
  polish: "Polish",
};

type Selected = { url: string; label: string; sub?: string; disclaimer?: string | null };

export function ToolsView() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [health, setHealth] = useState<Health | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [source, setSource] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<Asset[]>([]);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [active, setActive] = useState<Tool | null>(null);
  const [params, setParams] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.listTools().then(setTools).catch(() => {});
    api.listProducts().then(setProducts).catch(() => {});
    api.health().then(setHealth).catch(() => {});
  }, []);

  const grouped = useMemo(
    () => CATEGORY_ORDER.map((cat) => ({ cat, items: tools.filter((t) => t.category === cat) })).filter((g) => g.items.length),
    [tools],
  );

  async function onUpload(file: File) {
    setUploading(true);
    try {
      const { url } = await api.upload(file);
      setSource(url);
      setSelected({ url, label: "Source" });
    } finally {
      setUploading(false);
    }
  }

  function useProductPhoto(id: string) {
    setProductId(id);
    const p = products.find((x) => x.id === id);
    const photos = p ? parsePhotos(p.image_r2_keys) : [];
    const main = photos.find((x) => x.role === "main") ?? photos[0];
    if (main) {
      const url = `/api/uploads/${main.r2_key}`;
      setSource(url);
      setSelected({ url, label: p!.name });
    }
  }

  function openTool(tool: Tool) {
    const init: Record<string, string> = {};
    for (const i of tool.inputs) if (i.type === "select" && i.options?.length) init[i.name] = i.options[0];
    setParams(init);
    setActive(tool);
  }

  async function runTool() {
    if (!active || !selected) return;
    const tool = active;
    setBusy(true);
    try {
      const asset = await api.runTool({ tool_id: tool.id, source_image_url: selected.url, params, product_id: productId || undefined });
      setResults((prev) => [asset, ...prev]);
      const url = assetUrl(asset);
      if (asset.status === "done" && url) {
        setSelected({ url, label: tool.label, sub: Object.values(params).filter(Boolean).join(" · "), disclaimer: tool.disclaimer });
      }
      setActive(null);
    } finally {
      setBusy(false);
    }
  }

  const canRun = active?.inputs.every((i) => !i.required || (params[i.name] || "").trim().length > 0) ?? false;
  const strip = [
    ...(source ? [{ key: "src", failed: false, url: source, label: "Source" }] : []),
    ...results.map((a) => ({
      key: a.id,
      failed: a.status !== "done",
      url: assetUrl(a) || undefined,
      label: tools.find((t) => t.id === a.template_id.replace("tool:", ""))?.label ?? a.template_id,
    })),
  ];

  return (
    <div className="h-full flex flex-col">
      <header className="h-10 shrink-0 px-4 border-b border-border bg-background flex items-center justify-between">
        <h1 className="text-sm font-semibold">Image tools</h1>
        <div className="flex items-center gap-2">
          <select
            className={`${viewSelectClass} max-w-[220px]`}
            value={productId}
            onChange={(e) => useProductPhoto(e.target.value)}
            title="Use a product's main photo"
          >
            <option value="">Pick a product photo…</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <label className={`${primaryButtonClass} cursor-pointer`}>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {source ? "Replace photo" : "Upload photo"}
          </label>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_300px]">
        {/* Canvas */}
        <section className="min-h-0 flex flex-col bg-sunken">
          <div className="flex-1 min-h-0 flex items-center justify-center p-6">
            {!selected ? (
              <label className="cursor-pointer w-full max-w-xl rounded-md border border-dashed border-border bg-surface flex flex-col items-center justify-center gap-3 py-24 text-muted hover:border-ring transition-colors">
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
                {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
                <span className="text-sm">{uploading ? "Uploading…" : "Upload a product photo (or pick a product above) to begin"}</span>
              </label>
            ) : (
              <div className="relative max-h-full max-w-full">
                <div className="absolute top-3 left-3 z-10 flex gap-2">
                  <span className="h-6 rounded-full bg-surface/90 backdrop-blur px-2.5 text-xs font-medium leading-6 shadow-raised">{selected.label}</span>
                  {selected.sub && <span className="h-6 rounded-full bg-surface/90 backdrop-blur px-2.5 text-xs leading-6 text-muted shadow-raised">{selected.sub}</span>}
                </div>
                <img src={selected.url} alt={selected.label} className="max-h-[70vh] max-w-full rounded-md shadow-float object-contain" />
                {busy && (
                  <div className="absolute inset-0 rounded-md bg-black/40 flex items-center justify-center text-on-primary gap-2 text-sm">
                    <Loader2 className="animate-spin" size={18} /> Rendering…
                  </div>
                )}
              </div>
            )}
          </div>

          {selected && (
            <div className="shrink-0 border-t border-border bg-surface">
              {selected.disclaimer && (
                <div className="px-4 pt-2 text-xs text-muted flex items-start gap-1.5">
                  <AlertTriangle size={12} className="shrink-0 mt-0.5" /> {selected.disclaimer}
                </div>
              )}
              <div className="flex items-center gap-2 px-4 py-2">
                <a href={selected.url} download className={secondaryButtonClass}>
                  <Download size={14} /> Download
                </a>
                {selected.url !== source && (
                  <button
                    onClick={() => setSource(selected.url)}
                    className={secondaryButtonClass}
                    title="Continue editing from this result"
                  >
                    <CornerUpLeft size={14} /> Use as source
                  </button>
                )}
                <div className="ml-auto flex items-center gap-2 overflow-x-auto max-w-[60%]">
                  {strip.map((t) => {
                    const isSel = !!t.url && selected.url === t.url;
                    const cls = "media-edge shrink-0 size-12 rounded-sm overflow-hidden";
                    if (t.failed || !t.url) {
                      return (
                        <Tooltip key={t.key} label={`${t.label} — failed`}>
                          <div className={`${cls} bg-sunken flex items-center justify-center`} role="img" aria-label={`${t.label} — failed`}>
                            <AlertTriangle size={15} className="text-danger" />
                          </div>
                        </Tooltip>
                      );
                    }
                    return (
                      <Tooltip key={t.key} label={t.label}>
                        <button onClick={() => setSelected({ url: t.url!, label: t.label })} className={cls} data-selected={isSel} aria-label={t.label}>
                          <img src={t.url} alt="" className="size-full object-cover" />
                        </button>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Tools rail */}
        <aside className="min-h-0 border-l border-border bg-surface overflow-y-auto">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="text-sm font-semibold">Directed edits</h2>
            <p className="text-[0.8125rem] text-muted mt-0.5">Applied to the image in the canvas. Also callable by your agent via /api/v1.</p>
          </div>
          {grouped.map(({ cat, items }) => (
            <div key={cat} className="px-2 py-2">
              <div className="section-label px-2 py-1">{CATEGORY_LABEL[cat]}</div>
              {items.map((tool) => {
                const Icon = ICONS[tool.icon] ?? Sparkles;
                // FAL-only tools need FAL_API_KEY; every other edit runs on the OpenRouter image model.
                const needsFal = !!tool.requiresFal && health !== null && !health.fal;
                const needsModel = !tool.requiresFal && health !== null && !health.openrouter;
                const needsKey = needsFal || needsModel;
                return (
                  <button
                    key={tool.id}
                    disabled={!selected || needsKey}
                    onClick={() => openTool(tool)}
                    title={
                      needsFal
                        ? "Requires FAL_API_KEY — set it in the app environment"
                        : needsModel
                          ? "Requires OPENROUTER_API_KEY — set it in the app environment"
                          : tool.description
                    }
                    className="w-full flex items-start gap-2.5 rounded-sm px-2 py-2 text-left hover:bg-sunken disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Icon size={16} className="text-muted mt-0.5 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">
                        {tool.label}
                        {needsFal && <span className="ml-1.5 text-xs text-muted font-normal">needs FAL key</span>}
                        {needsModel && <span className="ml-1.5 text-xs text-muted font-normal">needs model key</span>}
                      </span>
                      <span className="block text-[0.8125rem] text-muted line-clamp-1">{tool.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>
      </div>

      {/* Param panel */}
      {active && (
        <div className="fixed inset-0 bg-black/40 z-20 flex items-end sm:items-center justify-center p-4" onClick={() => !busy && setActive(null)}>
          <div className="bg-surface rounded-lg shadow-float w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              {(() => {
                const Icon = ICONS[active.icon] ?? Sparkles;
                return <Icon size={16} className="text-muted" />;
              })()}
              <h2 className="text-[0.9375rem] font-semibold">{active.label}</h2>
            </div>
            <p className="mt-1 text-sm text-muted">{active.description}</p>

            <div className="mt-4 space-y-3">
              {active.inputs.map((input) => (
                <div key={input.name}>
                  <label className="section-label block">{input.label}</label>
                  {input.type === "select" ? (
                    <select
                      className={`mt-1.5 ${selectClass}`}
                      value={params[input.name] ?? ""}
                      onChange={(e) => setParams((p) => ({ ...p, [input.name]: e.target.value }))}
                    >
                      {input.options?.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <TextInput
                      className="mt-1.5"
                      placeholder={input.placeholder}
                      value={params[input.name] ?? ""}
                      onChange={(e) => setParams((p) => ({ ...p, [input.name]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
              {active.inputs.length === 0 && <p className="text-sm text-muted">No options — just run it.</p>}
            </div>

            {active.disclaimer && (
              <p className="mt-3 text-xs text-muted flex gap-1.5">
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                {active.disclaimer}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <GhostButton onClick={() => !busy && setActive(null)}>Cancel</GhostButton>
              <PrimaryButton disabled={!canRun} busy={busy} onClick={runTool}>
                {busy ? "Rendering…" : "Run"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
