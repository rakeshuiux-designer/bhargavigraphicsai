import type { Enquiry } from "@/lib/types";

export type EnquiriesResult = { rows: Enquiry[]; error: string };

/** Load the latest enquiries for the admin area (service-role key, server only). */
export async function fetchEnquiries(): Promise<EnquiriesResult> {
  const SU = process.env.SUPABASE_URL;
  const SK = process.env.SUPABASE_SERVICE_KEY;
  if (!SU || !SK) return { rows: [], error: "Supabase is not configured." };
  try {
    const res = await fetch(`${SU}/rest/v1/enquiries?order=created_at.desc&limit=200`, {
      headers: {
        apikey: SK,
        Authorization: `Bearer ${SK}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) return { rows: [], error: "Could not load enquiries from Supabase." };
    const data = (await res.json()) as Enquiry[];
    return {
      rows: data.map((row) => ({
        ...row,
        conversion_status: row.conversion_status || "new",
        lead_quality: row.lead_quality || "low",
        channel: row.channel || "direct",
        revenue_value: row.revenue_value ?? null,
      })),
      error: "",
    };
  } catch {
    return { rows: [], error: "Could not load enquiries from Supabase." };
  }
}

export type Customer = {
  key: string;
  name: string;
  company: string;
  mobile: string;
  email: string;
  enquiries: number;
  lastAt: string;
  revenue: number;
  statuses: string[];
};

const digits = (s: string) => s.replace(/[^0-9]/g, "");

/** Group enquiries into customers by mobile (fallback email), without a new table. */
export function groupCustomers(rows: Enquiry[]): Customer[] {
  const map = new Map<string, Customer>();
  for (const row of rows) {
    const key = digits(row.mobile || "") || row.email || `enquiry-${row.id}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        key,
        name: row.name || "",
        company: row.company || "",
        mobile: row.mobile || "",
        email: row.email || "",
        enquiries: 1,
        lastAt: row.created_at,
        revenue: row.revenue_value || 0,
        statuses: [row.conversion_status],
      });
      continue;
    }
    existing.enquiries += 1;
    existing.revenue += row.revenue_value || 0;
    if (!existing.company && row.company) existing.company = row.company;
    if (!existing.email && row.email) existing.email = row.email;
    if (!existing.statuses.includes(row.conversion_status)) existing.statuses.push(row.conversion_status);
    if (new Date(row.created_at).getTime() > new Date(existing.lastAt).getTime()) existing.lastAt = row.created_at;
  }
  return [...map.values()].sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
}
