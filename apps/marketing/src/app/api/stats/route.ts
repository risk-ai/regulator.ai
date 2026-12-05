import { NextResponse } from "next/server";
import { ensureSchema } from "@/lib/ensure-schema";

export const revalidate = 300; // cache 5 minutes

interface StatsRow {
  proposals: number;
  warrants: number;
  audit_events: number;
  policies: number;
}

const FALLBACK: StatsRow = {
  proposals: 163,
  warrants: 113,
  audit_events: 381,
  policies: 10,
};

export async function GET() {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    return NextResponse.json(FALLBACK);
  }

  try {
    // Dynamic import to avoid bundling pg in client
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });
    const client = await pool.connect();
    try {
      // Public metrics exclude test tenants (Stripe sandbox traffic shares
      // this database). tenants.is_test is added automatically by
      // ensureSchema; falls back to unfiltered counts if that fails.
      const live = `(tenant_id IS NULL OR tenant_id::text NOT IN (SELECT id::text FROM regulator.tenants WHERE is_test))`;
      const count = (table: string, filtered: boolean) =>
        `(SELECT COUNT(*)::int FROM regulator.${table}${filtered ? ` WHERE ${live}` : ""})`;
      const statsSql = (filtered: boolean) => `
        SELECT
          ${count("proposals", filtered)} AS proposals,
          ${count("warrants", filtered)} AS warrants,
          ${count("audit_log", filtered)} AS audit_events,
          ${count("policies", filtered)} AS policies
      `;
      await ensureSchema(client);
      let rows: StatsRow[];
      try {
        ({ rows } = await client.query<StatsRow>(statsSql(true)));
      } catch {
        ({ rows } = await client.query<StatsRow>(statsSql(false)));
      }
      return NextResponse.json(rows[0] || FALLBACK);
    } finally {
      client.release();
      await pool.end();
    }
  } catch {
    return NextResponse.json(FALLBACK);
  }
}
