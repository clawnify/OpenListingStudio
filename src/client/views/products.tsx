import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { api, type Product, type BrandKit } from "../api";
import { Card, Zone, CardTitle, DialogTitle, Chip, PrimaryButton, SecondaryButton, GhostButton, Field, TextInput, PreviewBanner, EmptyState, Skeleton, selectClass } from "../ui";

// Sample rows shown when the library is empty — the "Just a preview" convention.
const SAMPLE_ROWS = [
  { name: "Insulated Steel Water Bottle 32oz", category: "Kitchen & Dining", asin: "B0SAMPLE01", reviews: 48, launches: 2 },
  { name: "Bamboo Cutting Board Set (3-Piece)", category: "Kitchen & Dining", asin: "B0SAMPLE02", reviews: 31, launches: 1 },
  { name: "Ergonomic Memory-Foam Seat Cushion", category: "Home & Office", asin: "B0SAMPLE03", reviews: 87, launches: 3 },
];

export function ProductsView() {
  const nav = useNavigate();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [kits, setKits] = useState<BrandKit[]>([]);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({ name: "", category: "", asin: "", brand_kit_id: "" });

  useEffect(() => {
    api.listProducts().then(setProducts).catch(() => setProducts([]));
    api.listBrandKits().then(setKits).catch(() => {});
  }, []);

  async function create() {
    if (!draft.name.trim()) return;
    setBusy(true);
    try {
      const p = await api.createProduct({
        name: draft.name.trim(),
        category: draft.category,
        asin: draft.asin || undefined,
        brand_kit_id: draft.brand_kit_id || undefined,
      });
      nav(`/products/${p.id}`);
    } finally {
      setBusy(false);
    }
  }

  const empty = products !== null && products.length === 0;
  const kitName = (id: string) => kits.find((k) => k.id === id)?.name;

  return (
    <div>
      <header className="h-10 px-4 border-b border-border bg-background flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-sm font-semibold">Products</h1>
        <PrimaryButton onClick={() => setCreating(true)}>
          <Plus size={14} /> Add product
        </PrimaryButton>
      </header>

      <div className="p-6 max-w-[1100px]">
        {empty && <PreviewBanner />}

        <Card>
          <Zone first className="!p-0">
            <div className="px-5 pt-5 pb-3">
              <CardTitle>
                Product library · {empty ? `${SAMPLE_ROWS.length} sample` : `${products?.length ?? 0}`}
              </CardTitle>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-[0.8125rem] leading-5">
                <thead>
                  <tr className="border-b border-border text-muted font-medium text-left">
                    <th className="h-8 px-5 font-medium">Product</th>
                    <th className="h-8 px-3 font-medium">Brand kit</th>
                    <th className="h-8 px-3 font-medium">ASIN</th>
                    <th className="h-8 px-3 font-medium text-right">Reviews</th>
                    <th className="h-8 px-5 font-medium text-right">Launches</th>
                  </tr>
                </thead>
                <tbody>
                  {products === null &&
                    Array.from({ length: 4 }, (_, r) => (
                      <tr key={r} className="h-8 border-b border-rule">
                        {[0, 1, 2, 3, 4].map((c) => (
                          <td key={c} className="px-3 first:px-5 last:px-5">
                            <Skeleton className={`h-2.5 ${c === 0 ? "w-48" : "w-12"} ${c >= 3 ? "ml-auto" : ""}`} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  {empty
                    ? SAMPLE_ROWS.map((r) => (
                        <tr key={r.asin} className="border-b border-rule text-muted">
                          <td className="h-8 px-5 py-1.5">
                            {r.name} <Chip className="ml-1">sample</Chip>
                          </td>
                          <td className="h-8 px-3 py-1.5">—</td>
                          <td className="h-8 px-3 py-1.5 tabular-nums">{r.asin}</td>
                          <td className="h-8 px-3 py-1.5 text-right tabular-nums">{r.reviews}</td>
                          <td className="h-8 px-5 py-1.5 text-right tabular-nums">{r.launches}</td>
                        </tr>
                      ))
                    : (products || []).map((p) => (
                        <tr
                          key={p.id}
                          className="border-b border-rule hover:bg-sunken cursor-pointer"
                          onClick={() => nav(`/products/${p.id}`)}
                        >
                          <td className="h-8 px-5 py-1.5 font-medium">
                            {p.name}
                            {p.category && <span className="ml-2 text-xs font-normal text-muted">{p.category}</span>}
                          </td>
                          <td className="h-8 px-3 py-1.5">{kitName(p.brand_kit_id) ? <Chip>{kitName(p.brand_kit_id)}</Chip> : <span className="text-muted">—</span>}</td>
                          <td className="h-8 px-3 py-1.5 tabular-nums text-muted">{p.asin || "—"}</td>
                          <td className="h-8 px-3 py-1.5 text-right tabular-nums">{p.review_count ?? 0}</td>
                          <td className="h-8 px-5 py-1.5 text-right tabular-nums">{p.launch_count ?? 0}</td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
            {empty && (
              <EmptyState action={<SecondaryButton onClick={() => setCreating(true)}><Plus size={14} /> Add your first product</SecondaryButton>}>
                The rows above are sample data. Add a product, pull in its reviews, and run your first launch.
              </EmptyState>
            )}
          </Zone>
        </Card>
      </div>

      {creating && (
        <div className="fixed inset-0 bg-black/40 z-20 flex items-center justify-center p-4" onClick={() => !busy && setCreating(false)}>
          <div className="bg-surface rounded-lg shadow-float w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <DialogTitle>New product</DialogTitle>
            <div className="space-y-3">
              <Field label="Name">
                <TextInput autoFocus placeholder="Insulated Steel Water Bottle 32oz" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </Field>
              <Field label="Category">
                <TextInput placeholder="Kitchen & Dining" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
              </Field>
              <Field label="ASIN (optional)">
                <TextInput placeholder="B0XXXXXXXX" value={draft.asin} onChange={(e) => setDraft({ ...draft, asin: e.target.value })} />
              </Field>
              <Field label="Brand kit">
                <select
                  className={selectClass}
                  value={draft.brand_kit_id}
                  onChange={(e) => setDraft({ ...draft, brand_kit_id: e.target.value })}
                >
                  <option value="">No brand kit</option>
                  {kits.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <GhostButton onClick={() => setCreating(false)}>Cancel</GhostButton>
              <PrimaryButton busy={busy} disabled={!draft.name.trim()} onClick={create}>
                Create product
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
