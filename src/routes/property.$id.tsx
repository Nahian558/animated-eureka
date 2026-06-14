import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { MapPin, ArrowLeft, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { PROPERTY_TYPES, TENANT_PREFS, formatTk, type Property } from "@/lib/property";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";

export const Route = createFileRoute("/property/$id")({
  component: PropertyDetail,
});

function PropertyDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) setForm((f) => ({ ...f, email: u.email ?? "", name: (u.user_metadata?.full_name as string) ?? "" }));
    });
  }, []);

  const { data: p, isLoading } = useQuery({
    queryKey: ["property", id],
    queryFn: async (): Promise<(Property & { profiles: { full_name: string; phone: string | null } | null }) | null> => {
      const { data, error } = await supabase
        .from("properties")
        .select("*, profiles:owner_id(full_name, phone)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as never;
    },
  });

  const book = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in to book.");
      const { error } = await supabase.from("bookings").insert({
        property_id: id, user_id: user.id,
        name: form.name, phone: form.phone, email: form.email, message: form.message || null,
      });
      if (error) throw error;
    },
    onSuccess: () => { setDone(true); toast.success("Application submitted!"); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return (
    <div className="min-h-screen flex flex-col"><SiteHeader />
      <div className="flex-1 grid place-items-center text-muted-foreground">Loading…</div>
      <SiteFooter />
    </div>
  );

  if (!p) return (
    <div className="min-h-screen flex flex-col"><SiteHeader />
      <div className="flex-1 grid place-items-center text-center px-6">
        <div>
          <p className="text-2xl font-bold mb-2">Property not found</p>
          <Link to="/search"><Button variant="outline">Browse listings</Button></Link>
        </div>
      </div>
      <SiteFooter />
    </div>
  );

  const meta = PROPERTY_TYPES[p.type];
  const tenant = TENANT_PREFS[p.tenant_pref];
  const facilities = p.facilities?.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) ?? [];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="max-w-5xl mx-auto w-full px-6 py-8 flex-1">
        <Link to="/search" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Back to search
        </Link>

        <div className="aspect-[16/8] rounded-3xl overflow-hidden bg-muted mb-8">
          {p.image_url ? (
            <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full grid place-items-center text-9xl bg-gradient-to-br from-orange-200 to-rose-300">
              {meta.emoji}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{meta.label}</span>
              {p.tenant_pref !== "anyone" && (
                <span className="bg-accent text-accent-foreground px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{tenant.label}</span>
              )}
            </div>
            <h1 className="text-4xl font-display font-bold mb-2">{p.title}</h1>
            <p className="text-muted-foreground flex items-center gap-1">
              <MapPin className="size-4" /> {p.location}{p.details ? ` — ${p.details}` : ""}
            </p>
          </div>
          <div className="bg-foreground text-background px-6 py-3 rounded-2xl">
            <p className="font-display text-2xl font-bold">{formatTk(p.price)}</p>
            <p className="text-xs uppercase tracking-widest opacity-70">per month</p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-10">
          <div className="bg-surface border border-border rounded-2xl p-5">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">Rooms / Beds</p>
            <p className="text-2xl font-display font-bold">{p.rooms}</p>
          </div>
          {p.profiles && (
            <div className="bg-surface border border-border rounded-2xl p-5">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">Owner</p>
              <p className="font-semibold">{p.profiles.full_name || "Verified Owner"}</p>
              {p.profiles.phone && <p className="text-sm text-muted-foreground mt-0.5">📞 {p.profiles.phone}</p>}
            </div>
          )}
          <div className="bg-surface border border-border rounded-2xl p-5">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">Listed</p>
            <p className="font-semibold">{new Date(p.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        {facilities.length > 0 && (
          <div className="mb-10">
            <h3 className="text-xl font-display font-bold mb-4">✅ Facilities</h3>
            <div className="flex flex-wrap gap-2">
              {facilities.map((f) => (
                <span key={f} className="bg-muted px-3 py-1.5 rounded-full text-sm">{f}</span>
              ))}
            </div>
          </div>
        )}

        <div className="bg-surface border border-border rounded-3xl p-8 shadow-card">
          <h2 className="text-2xl font-display font-bold mb-2">📝 Apply / Book Now</h2>
          <p className="text-sm text-muted-foreground mb-6">The owner will contact you with details.</p>
          {done ? (
            <div className="text-center py-10">
              <div className="size-16 mx-auto bg-success text-success-foreground rounded-full grid place-items-center mb-4">
                <Check className="size-8" />
              </div>
              <h3 className="text-xl font-bold mb-2">Application submitted!</h3>
              <p className="text-muted-foreground mb-6">The owner will reach out to you soon.</p>
              <Link to="/"><Button variant="outline">Back to home</Button></Link>
            </div>
          ) : !user ? (
            <div className="text-center py-6 border-2 border-dashed border-border rounded-2xl">
              <p className="font-semibold mb-2">Sign in to apply</p>
              <p className="text-sm text-muted-foreground mb-4">Create a free account to send a booking request.</p>
              <Button onClick={() => navigate({ to: "/auth" })}>Sign in / Register</Button>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); book.mutate(); }} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div><Label>Full name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></div>
                <div><Label>Phone *</Label><Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" /></div>
              </div>
              <div><Label>Email *</Label><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><Label>Message</Label><Textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Any specific requirements…" /></div>
              <Button type="submit" disabled={book.isPending} size="lg" className="w-full">
                {book.isPending ? "Submitting…" : "📤 Submit application"}
              </Button>
            </form>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
