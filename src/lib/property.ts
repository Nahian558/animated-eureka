export const PROPERTY_TYPES = {
  boys_hostel: { label: "Boys Hostel", labelBn: "ছেলেদের হোস্টেল", emoji: "🟦" },
  girls_hostel: { label: "Girls Hostel", labelBn: "মেয়েদের হোস্টেল", emoji: "🟣" },
  bachelor_flat: { label: "Bachelor Flat", labelBn: "ব্যাচেলর ফ্ল্যাট", emoji: "🏠" },
  family_house: { label: "Family House", labelBn: "ফ্যামিলি বাসা", emoji: "👨‍👩‍👧" },
  sublet: { label: "Sublet / Room", labelBn: "সাবলেট", emoji: "🚪" },
} as const;

export type PropertyTypeKey = keyof typeof PROPERTY_TYPES;

export const TENANT_PREFS = {
  anyone: { label: "Anyone", labelBn: "যেকেউ" },
  bachelor_only: { label: "Bachelor OK", labelBn: "ব্যাচেলর" },
  family_only: { label: "Family Only", labelBn: "ফ্যামিলি" },
} as const;

export type TenantPrefKey = keyof typeof TENANT_PREFS;

export function formatTk(n: number | string) {
  const v = typeof n === "string" ? Number(n) : n;
  return "৳" + new Intl.NumberFormat("en-IN").format(Math.round(v));
}

export type Property = {
  id: string;
  title: string;
  location: string;
  price: number;
  type: PropertyTypeKey;
  tenant_pref: TenantPrefKey;
  rooms: number;
  facilities: string | null;
  details: string | null;
  image_url: string | null;
  lat: number | null;
  lng: number | null;
  is_active: boolean;
  owner_id: string | null;
  created_at: string;
};
