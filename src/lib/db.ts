import "server-only";
import postgres from "postgres";
import { env } from "./env";

declare global {
  var __kiwwangSql: postgres.Sql | undefined;
}

// One pool per server instance; reused across hot reloads in dev.
// prepare: false so it works through Supabase's pooler.
export const sql =
  globalThis.__kiwwangSql ??
  postgres(env.databaseUrl || "postgres://localhost/kiwwang", {
    max: 5,
    prepare: false,
    idle_timeout: 20,
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== "production") globalThis.__kiwwangSql = sql;
