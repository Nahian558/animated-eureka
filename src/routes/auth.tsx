import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const AuthSearch = z.object({ mode: z.enum(["login", "register"]).optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: AuthSearch,
  head: () => ({ meta: [{ title: "Sign in — StayFinder" }] }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">(search.mode ?? "login");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"student" | "owner">("student");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: fullName, phone, role },
          },
        });
        if (error) throw error;
        toast.success("Account created! Welcome.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Signed in.");
      }
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 grid place-items-center px-6 py-12">
        <div className="w-full max-w-md bg-surface border border-border rounded-3xl p-8 shadow-card">
          <div className="text-center mb-8">
            <Link to="/" className="font-display text-2xl text-primary font-bold tracking-tighter">StayFinder</Link>
            <h1 className="text-2xl font-display font-bold mt-4">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="text-sm text-muted-foreground font-bengali mt-1">
              {mode === "login" ? "আবার স্বাগতম" : "আপনার অ্যাকাউন্ট তৈরি করুন"}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "register" && (
              <>
                <div><Label>Full name</Label><Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" /></div>
                <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" /></div>
                <div>
                  <Label>I want to</Label>
                  <div className="grid grid-cols-2 gap-2 mt-1.5">
                    <button type="button" onClick={() => setRole("student")} className={`p-3 rounded-xl border-2 text-sm font-medium transition-colors ${role === "student" ? "border-primary bg-primary/5 text-primary" : "border-border"}`}>
                      🔍 Find a place
                    </button>
                    <button type="button" onClick={() => setRole("owner")} className={`p-3 rounded-xl border-2 text-sm font-medium transition-colors ${role === "owner" ? "border-primary bg-primary/5 text-primary" : "border-border"}`}>
                      🏠 List property
                    </button>
                  </div>
                </div>
              </>
            )}
            <div><Label>Email</Label><Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><Label>Password</Label><Input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" /></div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            {mode === "login" ? "New here? " : "Already have an account? "}
            <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="text-primary font-semibold hover:underline">
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
