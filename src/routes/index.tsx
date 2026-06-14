import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { PropertyCard } from "@/components/property-card";
import { PROPERTY_TYPES, type Property } from "@/lib/property";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StayFinder — Dhaka's Trusted Housing Platform" },
      { name: "description", content: "Find hostels, bachelor flats, family houses and sublets across Dhaka. ঢাকায় আপনার পছন্দের বাসা খুঁজুন।" },
      { property: "og:title", content: "StayFinder — Dhaka's Trusted Housing Platform" },
      { property: "og:description", content: "Find hostels, bachelor flats, family houses and sublets across Dhaka." },
    ],
  }),
  component: Home,
});

function Home() {
  const [q, setQ] = useState("");
  const { data: properties } = useQuery({
    queryKey: ["properties", "featured"],
    queryFn: async (): Promise<Property[]> => {
      const { data, error } = await supabase
        .from("properties")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(12);
      if (error) throw error;
      return (data as Property[]) ?? [];
    },
  });

  const { data: count } = useQuery({
    queryKey: ["properties", "count"],
    queryFn: async () => {
      const { count } = await supabase.from("properties").select("*", { count: "exact", head: true }).eq("is_active", true);
      return count ?? 0;
    },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* Hero */}
      <header className="relative px-6 py-20 md:py-28 max-w-7xl mx-auto w-full text-center animate-fade-up">
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[80%] h-[400px] bg-gradient-to-r from-primary/30 via-primary-glow/20 to-teal/30 blur-3xl rounded-full -z-10 animate-float-slow" />
        <div className="inline-flex items-center gap-2 glass px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6">
          <Sparkles className="size-3.5 text-primary" /> <span className="font-bengali normal-case tracking-normal">ঢাকার সেরা হাউজিং প্ল্যাটফর্ম</span>
        </div>
        <h1 className="font-display text-5xl md:text-7xl tracking-tight text-balance mb-4 font-extrabold">
          Find your place in <span className="gradient-text">Dhaka</span>
        </h1>
        <p className="font-bengali text-xl md:text-2xl text-muted-foreground mb-10">
          ঢাকায় আপনার ঠিকানা খুঁজুন — হোস্টেল, ব্যাচেলর ফ্ল্যাট, ফ্যামিলি বাসা
        </p>

        <form
          onSubmit={(e) => { e.preventDefault(); window.location.href = `/search?q=${encodeURIComponent(q)}`; }}
          className="max-w-2xl mx-auto glass-strong rounded-2xl shadow-elevated p-2 flex flex-col md:flex-row gap-2 focus-within:shadow-[var(--shadow-glow)] transition-shadow"
        >
          <div className="flex-1 flex items-center gap-2 px-4">
            <Search className="size-5 text-primary" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="এলাকা বা বাসার নাম... (Dhanmondi, Mirpur...)"
              className="flex-1 py-4 outline-none bg-transparent font-bengali text-lg placeholder:text-muted-foreground/60"
            />
          </div>
          <Button type="submit" size="lg" className="px-8 text-base font-bold rounded-xl bg-gradient-to-r from-primary to-primary-glow hover:opacity-95">
            Search / খুঁজুন
          </Button>
        </form>

        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {Object.entries(PROPERTY_TYPES).map(([k, v]) => (
            <Link key={k} to="/search" search={{ type: k } as never}>
              <span className="px-4 py-2 rounded-full glass text-sm font-semibold hover:border-primary hover:text-primary transition-colors inline-flex items-center gap-1.5">
                <span>{v.emoji}</span> {v.label}
              </span>
            </Link>
          ))}
        </div>
      </header>

      {/* Stats */}
      <section className="px-6 py-8 border-y border-border bg-muted/40">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { label: "Properties Listed", value: `${count ?? 0}+` },
            { label: "Dhaka Areas", value: "48" },
            { label: "Property Types", value: "5" },
            { label: "Support", value: "24/7" },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-mono text-[10px] text-muted-foreground mb-1 uppercase tracking-widest">{s.label}</p>
              <p className="text-2xl md:text-3xl font-display font-bold text-foreground">{s.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured */}
      <main className="px-6 py-16 max-w-7xl mx-auto w-full">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="text-3xl font-display font-bold tracking-tight">Featured Properties</h2>
            <p className="font-bengali text-muted-foreground mt-1">সেরা আবাসনগুলো আপনার জন্য</p>
          </div>
          <Link to="/search" className="text-sm font-semibold underline underline-offset-4 hover:text-primary">
            View all →
          </Link>
        </div>

        {!properties ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] bg-muted rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-border rounded-3xl">
            <div className="text-6xl mb-4">🏠</div>
            <p className="text-lg font-semibold mb-1">No properties listed yet</p>
            <p className="text-sm text-muted-foreground mb-6">Be the first owner to list a property on StayFinder.</p>
            <Link to="/auth" search={{ mode: "register" } as never}>
              <Button>Become an owner</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {properties.map((p, i) => (<PropertyCard key={p.id} p={p} idx={i} />))}
          </div>
        )}
      </main>

      {/* How it works */}
      <section className="bg-foreground text-background py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-display font-bold mb-3 text-center">Simple search. Trusted results.</h2>
          <p className="font-bengali text-center text-background/60 mb-16">কীভাবে কাজ করে?</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            {[
              { n: "01", t: "Search", bn: "খুঁজুন", d: "Filter by area, budget, and tenant type." },
              { n: "02", t: "Verify", bn: "যাচাই", d: "Every listing is reviewed for authentic photos and pricing." },
              { n: "03", t: "Apply", bn: "Apply", d: "Submit your application through our secure portal." },
              { n: "04", t: "Move in", bn: "যান", d: "Owner confirms and you get the keys to your new home." },
            ].map((s) => (
              <div key={s.n} className="space-y-3">
                <span className="font-mono text-primary text-sm">{s.n}.</span>
                <h4 className="text-xl font-semibold">{s.t} <span className="font-bengali text-base text-background/60 ml-1">{s.bn}</span></h4>
                <p className="text-background/60 text-sm leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Owner CTA */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto bg-primary rounded-3xl p-12 text-primary-foreground text-center shadow-elevated">
          <ShieldCheck className="size-12 mx-auto mb-4 opacity-90" />
          <h2 className="text-4xl font-display font-bold mb-3">আপনার বাসা লিস্ট করুন</h2>
          <p className="text-primary-foreground/80 text-lg mb-8 max-w-xl mx-auto">
            Are you a property owner? Reach thousands of verified renters across Dhaka.
          </p>
          <Link to="/auth" search={{ mode: "register" } as never}>
            <Button size="lg" variant="secondary" className="font-bold px-8">
              List your property →
            </Button>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
