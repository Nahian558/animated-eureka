import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { PropertyCard } from "@/components/property-card";
import { PROPERTY_TYPES, TENANT_PREFS, type Property, type PropertyTypeKey, type TenantPrefKey } from "@/lib/property";
import { Button } from "@/components/ui/button";

const SearchSchema = z.object({
  q: z.string().optional(),
  type: z.enum(["boys_hostel", "girls_hostel", "bachelor_flat", "family_house", "sublet"]).optional(),
  tenant: z.enum(["anyone", "bachelor_only", "family_only"]).optional(),
  max: z.coerce.number().optional(),
});

export const Route = createFileRoute("/search")({
  validateSearch: SearchSchema,
  head: () => ({ meta: [{ title: "Search Properties — StayFinder" }, { name: "description", content: "Browse all available hostels, flats and houses across Dhaka." }] }),
  component: SearchPage,
});

function SearchPage() {
  const search = Route.useSearch();
  const nav = Route.useNavigate();
  const [q, setQ] = useState(search.q ?? "");
  const max = search.max ?? 100000;
  const type = search.type as PropertyTypeKey | undefined;
  const tenant = search.tenant as TenantPrefKey | undefined;

  const { data, isLoading } = useQuery({
    queryKey: ["search", search],
    queryFn: async () => {
      let query = supabase.from("properties").select("*").eq("is_active", true).order("created_at", { ascending: false });
      if (search.q) query = query.or(`title.ilike.%${search.q}%,location.ilike.%${search.q}%`);
      if (type) query = query.eq("type", type);
      if (tenant && tenant !== "anyone") query = query.in("tenant_pref", [tenant, "anyone"]);
      if (search.max) query = query.lte("price", search.max);
      const { data, error } = await query;
      if (error) throw error;
      return (data as Property[]) ?? [];
    },
  });

  const update = (patch: Record<string, unknown>) =>
    nav({ search: (prev: Record<string, unknown>) => ({ ...prev, ...patch }) as never, replace: true });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <div className="border-b border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <form
            onSubmit={(e) => { e.preventDefault(); update({ q: q || undefined }); }}
            className="flex gap-2 mb-4"
          >
            <div className="flex-1 flex items-center gap-2 bg-surface border border-border rounded-xl px-4">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Location or property name…"
                className="flex-1 py-3 outline-none bg-transparent"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => update({ type: undefined })}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${!type ? "bg-primary text-primary-foreground border-primary" : "bg-surface border-border hover:border-primary"}`}
            >All types</button>
            {Object.entries(PROPERTY_TYPES).map(([k, v]) => (
              <button key={k}
                onClick={() => update({ type: type === k ? undefined : k })}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors inline-flex items-center gap-1.5 ${type === k ? "bg-primary text-primary-foreground border-primary" : "bg-surface border-border hover:border-primary"}`}
              >
                <span>{v.emoji}</span> {v.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 mt-3">
            {Object.entries(TENANT_PREFS).map(([k, v]) => (
              <button key={k}
                onClick={() => update({ tenant: tenant === k ? undefined : k })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${tenant === k ? "bg-foreground text-background border-foreground" : "bg-surface border-border hover:border-foreground"}`}
              >
                {v.label}
              </button>
            ))}
            <div className="flex items-center gap-3 ml-auto text-sm">
              <SlidersHorizontal className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground whitespace-nowrap">Max ৳{max.toLocaleString()}</span>
              <input
                type="range" min={1000} max={100000} step={500} value={max}
                onChange={(e) => update({ max: Number(e.target.value) })}
                className="w-40 accent-primary"
              />
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto w-full px-6 py-10 flex-1">
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="aspect-[4/5] bg-muted rounded-2xl animate-pulse" />))}
          </div>
        ) : !data?.length ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-3">🏚</div>
            <p className="text-lg font-semibold">No properties match your filters</p>
            <p className="text-sm text-muted-foreground">Try widening your search.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-6">{data.length} {data.length === 1 ? "result" : "results"}</p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
              {data.map((p, i) => (<PropertyCard key={p.id} p={p} idx={i} />))}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
