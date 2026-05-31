/**
 * Kivity data access for the MCP server.
 *
 * Connects to the same Supabase Postgres database the Kivity web app uses, with the
 * service role key, and scopes every read/write to a single user resolved from a
 * Kivity access token (kind = 'mcp'). This replicates the app's row-level security
 * rules in code: a user sees their own children/activities plus those a co-parent has
 * shared with them. The point of the server is to give one parent's AI assistant the
 * SHARED truth that the assistant alone could never see.
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";

export interface ChildRow {
  id: string;
  name: string;
  age: number | null;
  school: string | null;
  colorCode: string | null;
}

export interface ActivityRow {
  id: string;
  parentId: string;
  childId: string | null;
  title: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  location: string | null;
  notes: string | null;
  isShared: boolean | null;
  status: string | null;
  isRecurring: boolean | null;
}

export interface KivityConfig {
  supabaseUrl: string;
  serviceRoleKey: string;
  apiToken: string;
}

export function loadConfig(): KivityConfig {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL || "";
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";
  const apiToken = process.env.KIVITY_API_TOKEN || "";

  const missing: string[] = [];
  if (!supabaseUrl) missing.push("SUPABASE_URL");
  if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!apiToken) missing.push("KIVITY_API_TOKEN");
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  return { supabaseUrl, serviceRoleKey, apiToken };
}

export class KivityClient {
  private admin: SupabaseClient;
  private apiToken: string;
  private userId: string | null = null;

  constructor(config: KivityConfig) {
    this.admin = createClient(config.supabaseUrl, config.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    this.apiToken = config.apiToken;
  }

  /** Resolve and cache the user behind the API token. Throws if invalid/revoked. */
  async getUserId(): Promise<string> {
    if (this.userId) return this.userId;
    const { data, error } = await this.admin
      .from("access_tokens")
      .select("user_id, kind, revoked")
      .eq("token", this.apiToken)
      .maybeSingle();

    if (error) throw new Error(`Token lookup failed: ${error.message}`);
    if (!data || data.revoked || data.kind !== "mcp") {
      throw new Error(
        "KIVITY_API_TOKEN is invalid, revoked, or not an 'mcp' token. Generate one from the Kivity app (Notification settings) or with the documented SQL."
      );
    }
    void this.admin
      .from("access_tokens")
      .update({ last_used_at: new Date().toISOString() })
      .eq("token", this.apiToken);

    this.userId = data.user_id as string;
    return this.userId;
  }

  /** Child ids this user can see (own + co-parent-shared). */
  private async getVisibleChildIds(userId: string): Promise<string[]> {
    const own = await this.admin.from("ChildProfile").select("id").eq("parentId", userId);
    const shares = await this.admin.from("ChildShare").select("childId").eq("userId", userId);
    const ids = new Set<string>();
    for (const c of own.data || []) ids.add((c as { id: string }).id);
    for (const s of shares.data || []) ids.add((s as { childId: string }).childId);
    return Array.from(ids);
  }

  async listChildren(): Promise<ChildRow[]> {
    const userId = await this.getUserId();
    const ids = await this.getVisibleChildIds(userId);
    if (ids.length === 0) return [];
    const { data, error } = await this.admin
      .from("ChildProfile")
      .select("id, name, age, school, colorCode")
      .in("id", ids);
    if (error) throw new Error(error.message);
    return (data || []) as ChildRow[];
  }

  /** Map childId -> name for labelling. */
  private async childNameMap(): Promise<Map<string, string>> {
    const children = await this.listChildren();
    const map = new Map<string, string>();
    for (const c of children) map.set(c.id, c.name);
    return map;
  }

  /**
   * Activities visible to the user, optionally filtered by ISO date range (inclusive)
   * and/or a single child id. Returns rows with a resolved childName.
   */
  async listActivities(opts: {
    from?: string;
    to?: string;
    childId?: string;
  }): Promise<Array<ActivityRow & { childName: string | null }>> {
    const userId = await this.getUserId();
    const visibleChildIds = await this.getVisibleChildIds(userId);
    const nameMap = await this.childNameMap();

    // Owned activities.
    const ownedRes = await this.admin.from("Activity").select("*").eq("parentId", userId);
    if (ownedRes.error) throw new Error(ownedRes.error.message);

    // Shared activities for visible children.
    let sharedRows: ActivityRow[] = [];

    if (visibleChildIds.length > 0) {
      const sharedRes = await this.admin
        .from("Activity")
        .select("*")
        .in("childId", visibleChildIds)
        .eq("isShared", true);
      if (sharedRes.error) throw new Error(sharedRes.error.message);
      sharedRows = (sharedRes.data || []) as ActivityRow[];
    }

    const byId = new Map<string, ActivityRow>();
    for (const a of (ownedRes.data || []) as ActivityRow[]) byId.set(a.id, a);
    for (const a of sharedRows) if (!byId.has(a.id)) byId.set(a.id, a);

    let rows = Array.from(byId.values());

    if (opts.childId) rows = rows.filter((a) => a.childId === opts.childId);
    if (opts.from) rows = rows.filter((a) => (a.date || "").slice(0, 10) >= opts.from!);
    if (opts.to) rows = rows.filter((a) => (a.date || "").slice(0, 10) <= opts.to!);

    rows.sort((a, b) => {
      const da = `${(a.date || "").slice(0, 10)} ${a.startTime || "00:00"}`;
      const db = `${(b.date || "").slice(0, 10)} ${b.startTime || "00:00"}`;
      return da.localeCompare(db);
    });

    return rows.map((a) => ({ ...a, childName: a.childId ? nameMap.get(a.childId) || null : null }));
  }

  /** Resolve a child by exact (case-insensitive) name to its id. */
  async findChildIdByName(name: string): Promise<string | null> {
    const children = await this.listChildren();
    const match = children.find((c) => c.name.toLowerCase() === name.toLowerCase());
    return match ? match.id : null;
  }

  /** Create a new activity owned by this user. */
  async createActivity(input: {
    title: string;
    date: string;
    startTime?: string;
    endTime?: string;
    childId?: string;
    location?: string;
    notes?: string;
    isShared?: boolean;
  }): Promise<ActivityRow> {
    const userId = await this.getUserId();
    const now = new Date().toISOString();
    const row = {
      parentId: userId,
      childId: input.childId ?? null,
      title: input.title,
      date: input.date,
      startTime: input.startTime ?? null,
      endTime: input.endTime ?? null,
      location: input.location ?? null,
      notes: input.notes ?? null,
      isShared: input.isShared ?? true,
      status: "pending",
      isRecurring: false,
      createdAt: now,
      updatedAt: now,
    };
    const { data, error } = await this.admin.from("Activity").insert(row).select().single();
    if (error) throw new Error(error.message);
    return data as ActivityRow;
  }
}
