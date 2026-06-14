import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import type { User } from "@supabase/supabase-js";

export function SiteHeader() {
  const [user, setUser] = useState<User | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  };

  return (
    <nav className={`sticky top-0 z-50 glass transition-shadow ${scrolled ? "shadow-card" : ""}`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="font-display text-xl tracking-tight font-extrabold">
            <span className="gradient-text">Stay</span>
            <span>Finder</span>
          </Link>
          <div className="hidden md:flex gap-1 text-sm font-semibold">
            <Link to="/search" className="px-3 py-1.5 rounded-full text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors">
              Browse <span className="font-bengali text-xs">বাসা</span>
            </Link>
            {user && (
              <Link to="/dashboard" className="px-3 py-1.5 rounded-full text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors">
                Dashboard
              </Link>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <Link to="/dashboard" className="hidden sm:inline-flex">
                <Button variant="ghost" size="sm">My Account</Button>
              </Link>
              <Button onClick={signOut} variant="outline" size="sm">Sign out</Button>
            </>
          ) : (
            <>
              <Link to="/auth"><Button variant="ghost" size="sm">Login</Button></Link>
              <Link to="/auth" search={{ mode: "register" } as never}>
                <Button size="sm" className="rounded-full font-bold shadow-[var(--shadow-glow)] bg-gradient-to-r from-primary to-primary-glow hover:opacity-90">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-12 px-6 mt-20">
      <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-10">
        <div className="max-w-sm">
          <div className="font-display text-2xl tracking-tight font-extrabold">
            <span className="gradient-text">Stay</span>Finder
          </div>
          <p className="text-sm text-muted-foreground mt-4 font-bengali leading-relaxed">
            ঢাকার সবথেকে নির্ভরযোগ্য আবাসন প্ল্যাটফর্ম। হোস্টেল, ব্যাচেলর ফ্ল্যাট, ফ্যামিলি বাসা — সব এক জায়গায়।
          </p>
        </div>
        <div>
          <h5 className="font-mono text-xs uppercase tracking-widest mb-4 text-muted-foreground">Browse</h5>
          <ul className="space-y-2 text-sm">
            <li><Link to="/search" className="hover:text-primary">All listings</Link></li>
            <li><Link to="/search" className="hover:text-primary">Boys Hostel</Link></li>
            <li><Link to="/search" className="hover:text-primary">Girls Hostel</Link></li>
            <li><Link to="/search" className="hover:text-primary">Family House</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="font-mono text-xs uppercase tracking-widest mb-4 text-muted-foreground">Owners</h5>
          <p className="text-sm text-muted-foreground mb-3">List your property and reach thousands of renters across Dhaka.</p>
          <Link to="/auth" search={{ mode: "register" } as never}>
            <Button variant="outline" size="sm">List your property</Button>
          </Link>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-10 pt-6 border-t border-border flex flex-col md:flex-row justify-between text-xs text-muted-foreground gap-3">
        <p>© 2026 StayFinder · Built for Dhaka</p>
        <div className="font-mono uppercase tracking-widest">Dhaka, Bangladesh</div>
      </div>
    </footer>
  );
}
