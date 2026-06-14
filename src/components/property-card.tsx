import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { PROPERTY_TYPES, TENANT_PREFS, formatTk, type Property } from "@/lib/property";

const gradients = [
  "from-orange-200 to-rose-300",
  "from-amber-200 to-orange-300",
  "from-rose-200 to-pink-300",
  "from-sky-200 to-indigo-300",
  "from-emerald-200 to-teal-300",
  "from-violet-200 to-fuchsia-300",
  "from-yellow-200 to-amber-300",
  "from-slate-200 to-zinc-300",
];

export function PropertyCard({ p, idx = 0 }: { p: Property; idx?: number }) {
  const meta = PROPERTY_TYPES[p.type];
  const tenant = TENANT_PREFS[p.tenant_pref];
  return (
    <Link
      to="/property/$id"
      params={{ id: p.id }}
      className="group block animate-fade-up"
      style={{ animationDelay: `${(idx % 8) * 40}ms` }}
    >
      <div className="aspect-[4/5] rounded-2xl mb-3 relative overflow-hidden bg-muted">
        {p.image_url ? (
          <img
            src={p.image_url}
            alt={p.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${gradients[idx % gradients.length]} flex items-center justify-center text-6xl`}>
            <span>{meta.emoji}</span>
          </div>
        )}
        <span className="absolute top-3 left-3 bg-background/90 backdrop-blur px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
          {meta.label}
        </span>
        {p.tenant_pref !== "anyone" && (
          <span className="absolute top-3 right-3 bg-primary text-primary-foreground px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
            {tenant.label}
          </span>
        )}
      </div>
      <div className="flex justify-between items-start gap-2">
        <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
          {p.title}
        </h3>
        <p className="font-mono text-sm font-bold text-primary whitespace-nowrap">
          {formatTk(p.price)}<span className="text-[10px] text-muted-foreground font-medium">/mo</span>
        </p>
      </div>
      <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
        <MapPin className="size-3.5" /> {p.location}
      </p>
      <p className="text-xs text-muted-foreground mt-1">🛏 {p.rooms} {p.rooms === 1 ? "room" : "rooms"}</p>
    </Link>
  );
}
