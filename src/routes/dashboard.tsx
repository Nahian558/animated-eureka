import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Power } from "lucide-react";
import { PROPERTY_TYPES, formatTk, type Property } from "@/lib/property";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — StayFinder" }] }),
  component: Dashboard,
});

type Booking = {
  id: string; property_id: string; name: string; phone: string; email: string;
  message: string | null; status: "pending" | "confirmed" | "rejected"; created_at: string;
  properties: { title: string; location: string } | null;
};

function Dashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user ?? null;
      if (!u) { navigate({ to: "/auth", replace: true }); return; }
      setUser(u);
      const { data: rs } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
      setRoles(rs?.map((r: { role: string }) => r.role) ?? []);
    });
  }, [navigate]);

  const isOwnerOrAdmin = roles.includes("owner") || roles.includes("admin");

  const myProps = useQuery({
    queryKey: ["my-props", user?.id],
    enabled: !!user && isOwnerOrAdmin,
    queryFn: async (): Promise<Property[]> => {
      const { data, error } = await supabase.from("properties").select("*").eq("owner_id", user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Property[];
    },
  });

  const myBookings = useQuery({
    queryKey: ["my-bookings", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Booking[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, properties(title, location)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Booking[]) ?? [];
    },
  });

  const incomingBookings = useQuery({
    queryKey: ["incoming-bookings", user?.id],
    enabled: !!user && isOwnerOrAdmin,
    queryFn: async (): Promise<Booking[]> => {
      const { data, error } = await supabase
        .from("bookings").select("*, properties!inner(title, location, owner_id)")
        .eq("properties.owner_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Booking[]) ?? [];
    },
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from("properties").update({ is_active: active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-props"] }),
  });

  const removeProp = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("properties").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Property removed."); qc.invalidateQueries({ queryKey: ["my-props"] }); },
  });

  const updateBookingStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Booking["status"] }) => {
      const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Updated."); qc.invalidateQueries({ queryKey: ["incoming-bookings"] }); },
  });

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-display font-bold">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Welcome back, {user.email}</p>
          </div>
          {isOwnerOrAdmin && (
            <Link to="/dashboard/property/$id" params={{ id: "new" }}>
              <Button size="lg"><Plus className="size-4 mr-1" /> Add property</Button>
            </Link>
          )}
        </div>

        <Tabs defaultValue={isOwnerOrAdmin ? "properties" : "bookings"}>
          <TabsList>
            {isOwnerOrAdmin && <TabsTrigger value="properties">My properties</TabsTrigger>}
            {isOwnerOrAdmin && <TabsTrigger value="incoming">Incoming bookings</TabsTrigger>}
            <TabsTrigger value="bookings">My applications</TabsTrigger>
          </TabsList>

          {isOwnerOrAdmin && (
            <TabsContent value="properties" className="mt-6">
              {myProps.isLoading ? <p className="text-muted-foreground">Loading…</p> : !myProps.data?.length ? (
                <div className="text-center py-16 border-2 border-dashed border-border rounded-3xl">
                  <p className="font-semibold mb-2">No properties yet</p>
                  <p className="text-sm text-muted-foreground mb-4">List your first property to get started.</p>
                  <Link to="/dashboard/property/$id" params={{ id: "new" }}><Button>Add property</Button></Link>
                </div>
              ) : (
                <div className="grid gap-3">
                  {myProps.data.map((p) => (
                    <div key={p.id} className="bg-surface border border-border rounded-2xl p-4 flex items-center gap-4">
                      <div className="size-20 rounded-xl bg-muted overflow-hidden flex-shrink-0 grid place-items-center text-3xl">
                        {p.image_url ? <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" /> : PROPERTY_TYPES[p.type].emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Link to="/property/$id" params={{ id: p.id }} className="font-semibold hover:text-primary truncate">{p.title}</Link>
                          {!p.is_active && <span className="text-[10px] uppercase font-bold bg-muted text-muted-foreground px-2 py-0.5 rounded">Inactive</span>}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{p.location} · {PROPERTY_TYPES[p.type].label}</p>
                        <p className="font-mono text-sm font-bold text-primary">{formatTk(p.price)}/mo</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => toggleActive.mutate({ id: p.id, active: !p.is_active })}><Power className="size-4" /></Button>
                        <Link to="/dashboard/property/$id" params={{ id: p.id }}><Button variant="ghost" size="icon"><Pencil className="size-4" /></Button></Link>
                        <Button variant="ghost" size="icon" onClick={() => { if (confirm("Delete this property?")) removeProp.mutate(p.id); }}><Trash2 className="size-4 text-destructive" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}

          {isOwnerOrAdmin && (
            <TabsContent value="incoming" className="mt-6">
              {incomingBookings.isLoading ? <p>Loading…</p> : !incomingBookings.data?.length ? (
                <p className="text-muted-foreground text-center py-10">No booking requests yet.</p>
              ) : (
                <div className="grid gap-3">
                  {incomingBookings.data.map((b) => (
                    <div key={b.id} className="bg-surface border border-border rounded-2xl p-5">
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <p className="font-semibold">{b.name} — <span className="text-muted-foreground font-normal">{b.properties?.title}</span></p>
                          <p className="text-sm text-muted-foreground">📞 {b.phone} · ✉ {b.email}</p>
                          {b.message && <p className="text-sm mt-2 bg-muted p-2 rounded-lg">{b.message}</p>}
                        </div>
                        <div className="flex flex-col gap-2 items-end">
                          <StatusBadge status={b.status} />
                          {b.status === "pending" && (
                            <div className="flex gap-1">
                              <Button size="sm" variant="outline" onClick={() => updateBookingStatus.mutate({ id: b.id, status: "rejected" })}>Reject</Button>
                              <Button size="sm" onClick={() => updateBookingStatus.mutate({ id: b.id, status: "confirmed" })}>Confirm</Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}

          <TabsContent value="bookings" className="mt-6">
            {myBookings.isLoading ? <p>Loading…</p> : !myBookings.data?.length ? (
              <div className="text-center py-16 border-2 border-dashed border-border rounded-3xl">
                <p className="font-semibold mb-2">No applications yet</p>
                <Link to="/search"><Button>Browse properties</Button></Link>
              </div>
            ) : (
              <div className="grid gap-3">
                {myBookings.data.map((b) => (
                  <Link key={b.id} to="/property/$id" params={{ id: b.property_id }} className="bg-surface border border-border rounded-2xl p-5 hover:border-primary transition-colors">
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <p className="font-semibold">{b.properties?.title}</p>
                        <p className="text-sm text-muted-foreground">{b.properties?.location}</p>
                        <p className="text-xs text-muted-foreground mt-1">Applied {new Date(b.created_at).toLocaleDateString()}</p>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
      <SiteFooter />
    </div>
  );
}

function StatusBadge({ status }: { status: "pending" | "confirmed" | "rejected" }) {
  const styles = {
    pending: "bg-warning/20 text-warning-foreground border-warning/40",
    confirmed: "bg-success/15 text-success border-success/40",
    rejected: "bg-destructive/15 text-destructive border-destructive/40",
  };
  return <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${styles[status]}`}>{status}</span>;
}
