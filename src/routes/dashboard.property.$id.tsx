import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";
import { PROPERTY_TYPES, TENANT_PREFS, type PropertyTypeKey, type TenantPrefKey } from "@/lib/property";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";

export const Route = createFileRoute("/dashboard/property/$id")({
  component: PropertyForm,
});

function PropertyForm() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const isNew = id === "new";

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "", location: "", price: 8000, type: "bachelor_flat" as PropertyTypeKey,
    tenant_pref: "anyone" as TenantPrefKey, rooms: 1, facilities: "", details: "", image_url: "",
  });

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user ?? null;
      if (!u) { navigate({ to: "/auth", replace: true }); return; }
      setUser(u);
      if (!isNew) {
        const { data: p } = await supabase.from("properties").select("*").eq("id", id).maybeSingle();
        if (p) setForm({
          title: p.title, location: p.location, price: Number(p.price), type: p.type,
          tenant_pref: p.tenant_pref, rooms: p.rooms, facilities: p.facilities ?? "",
          details: p.details ?? "", image_url: p.image_url ?? "",
        });
      }
    });
  }, [id, isNew, navigate]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      const payload = { ...form, price: Number(form.price), rooms: Number(form.rooms), owner_id: user.id };
      if (isNew) {
        // Ensure user has owner role
        await supabase.from("user_roles").upsert({ user_id: user.id, role: "owner" }, { onConflict: "user_id,role" });
        const { error } = await supabase.from("properties").insert(payload);
        if (error) throw error;
        toast.success("Property created!");
      } else {
        const { error } = await supabase.from("properties").update(payload).eq("id", id);
        if (error) throw error;
        toast.success("Saved.");
      }
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error((err as Error).message);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-2xl mx-auto w-full px-6 py-10">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Back to dashboard
        </Link>
        <h1 className="text-3xl font-display font-bold mb-2">{isNew ? "Add property" : "Edit property"}</h1>
        <p className="text-sm text-muted-foreground mb-8">Fill in the details below. You can edit later.</p>

        <form onSubmit={save} className="space-y-5">
          <div><Label>Title *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Green View Apartment" /></div>
          <div className="grid md:grid-cols-2 gap-4">
            <div><Label>Location *</Label><Input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Mirpur-10, Dhaka" /></div>
            <div><Label>Address details</Label><Input value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Road, Block, House" /></div>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div><Label>Price / month (৳) *</Label><Input required type="number" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></div>
            <div><Label>Rooms / Beds</Label><Input type="number" min={1} value={form.rooms} onChange={(e) => setForm({ ...form, rooms: Number(e.target.value) })} /></div>
            <div>
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as PropertyTypeKey })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PROPERTY_TYPES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.emoji} {v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Tenant preference</Label>
            <Select value={form.tenant_pref} onValueChange={(v) => setForm({ ...form, tenant_pref: v as TenantPrefKey })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TENANT_PREFS).map(([k, v]) => (<SelectItem key={k} value={k}>{v.label}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Facilities (comma separated)</Label><Textarea rows={2} value={form.facilities} onChange={(e) => setForm({ ...form, facilities: e.target.value })} placeholder="WiFi, Generator, Security, Gas…" /></div>
          <div><Label>Image URL (optional)</Label><Input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." /></div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={loading} size="lg">{loading ? "Saving…" : isNew ? "Create property" : "Save changes"}</Button>
            <Link to="/dashboard"><Button type="button" variant="outline" size="lg">Cancel</Button></Link>
          </div>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
