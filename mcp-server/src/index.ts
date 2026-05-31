#!/usr/bin/env node
/**
 * Kivity MCP Server
 *
 * Exposes one Kivity family's shared activity schedule to any MCP-capable personal AI
 * assistant (Claude Desktop, and other MCP clients). The assistant can read the
 * children, read activities in a date range, find scheduling conflicts, and add an
 * activity — all scoped to the user behind KIVITY_API_TOKEN, including the activities a
 * co-parent has shared. This is the value the assistant cannot get alone: the SHARED
 * source of truth across both households.
 *
 * Transport: stdio (works with Claude Desktop and most local MCP clients).
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { KivityClient, loadConfig, ActivityRow } from "./kivity.js";

function formatActivity(a: ActivityRow & { childName: string | null }): string {
  const date = (a.date || "").slice(0, 10);
  const time = a.startTime ? `${a.startTime}${a.endTime ? `–${a.endTime}` : ""}` : "all day";
  const who = a.childName ? ` [${a.childName}]` : "";
  const where = a.location ? ` @ ${a.location}` : "";
  const status = a.status && a.status !== "pending" ? ` (${a.status})` : "";
  return `• ${date} ${time}${who} — ${a.title}${where}${status}`;
}

/** Today's date in ISO (server local time). */
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main(): Promise<void> {
  const config = loadConfig();
  const kivity = new KivityClient(config);

  // Fail fast if the token is bad, with a clear message on stderr.
  await kivity.getUserId();

  const server = new McpServer({ name: "kivity", version: "1.0.0" });

  server.tool(
    "list_children",
    "List the children in this Kivity family that the user can see (their own plus any shared by a co-parent). Returns names, ages, schools.",
    async () => {
      const children = await kivity.listChildren();
      if (children.length === 0) {
        return { content: [{ type: "text", text: "No children found for this account." }] };
      }
      const text = children
        .map((c) => {
          const bits = [c.name];
          if (typeof c.age === "number") bits.push(`age ${c.age}`);
          if (c.school) bits.push(c.school);
          return `• ${bits.join(", ")} (id: ${c.id})`;
        })
        .join("\n");
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "list_activities",
    "List the family's activities in a date range, including activities shared by a co-parent. Dates are ISO 'YYYY-MM-DD'. Defaults to the next 14 days when no range is given.",
    {
      from: z.string().optional().describe("Start date, ISO YYYY-MM-DD (inclusive)."),
      to: z.string().optional().describe("End date, ISO YYYY-MM-DD (inclusive)."),
      childName: z.string().optional().describe("Filter to one child by name."),
    },
    async (args) => {
      const from = args.from || todayISO();
      const to = args.to || addDaysISO(from, 14);
      let childId: string | undefined;
      if (args.childName) {
        const resolved = await kivity.findChildIdByName(args.childName);
        if (!resolved) {
          return {
            content: [{ type: "text", text: `No child named "${args.childName}" was found.` }],
          };
        }
        childId = resolved;
      }
      const activities = await kivity.listActivities({ from, to, childId });
      if (activities.length === 0) {
        return {
          content: [{ type: "text", text: `No activities between ${from} and ${to}.` }],
        };
      }
      const text = `Activities ${from} to ${to}:\n` + activities.map(formatActivity).join("\n");
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "whats_next",
    "Show the next few upcoming activities from today onward — useful for a quick 'what's coming up' answer.",
    {
      count: z.number().int().positive().max(50).optional().describe("How many to show (default 5)."),
    },
    async (args) => {
      const count = args.count ?? 5;
      const from = todayISO();
      const to = addDaysISO(from, 60);
      const activities = await kivity.listActivities({ from, to });
      if (activities.length === 0) {
        return { content: [{ type: "text", text: "Nothing scheduled in the next 60 days." }] };
      }
      const text = activities.slice(0, count).map(formatActivity).join("\n");
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "find_conflicts",
    "Find activities that overlap in time on the same day within a date range (default the next 14 days). Helps a parent spot double-bookings across both households.",
    {
      from: z.string().optional().describe("Start date, ISO YYYY-MM-DD."),
      to: z.string().optional().describe("End date, ISO YYYY-MM-DD."),
    },
    async (args) => {
      const from = args.from || todayISO();
      const to = args.to || addDaysISO(from, 14);
      const activities = (await kivity.listActivities({ from, to })).filter((a) => a.startTime);

      const byDay = new Map<string, typeof activities>();
      for (const a of activities) {
        const day = (a.date || "").slice(0, 10);
        const list = byDay.get(day) || [];
        list.push(a);
        byDay.set(day, list);
      }

      const conflicts: string[] = [];
      for (const [day, list] of byDay) {
        const sorted = [...list].sort((x, y) => (x.startTime || "").localeCompare(y.startTime || ""));
        for (let i = 0; i < sorted.length - 1; i++) {
          const a = sorted[i];
          const b = sorted[i + 1];
          const aEnd = a.endTime || a.startTime || "";
          if (b.startTime && aEnd && b.startTime < aEnd) {
            conflicts.push(
              `! ${day}: "${a.title}"${a.childName ? ` [${a.childName}]` : ""} (${a.startTime}–${a.endTime || "?"}) overlaps "${b.title}"${b.childName ? ` [${b.childName}]` : ""} (${b.startTime}–${b.endTime || "?"})`
            );
          }
        }
      }

      const text =
        conflicts.length > 0
          ? `Found ${conflicts.length} possible conflict(s):\n${conflicts.join("\n")}`
          : `No scheduling conflicts found between ${from} and ${to}.`;
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "create_activity",
    "Add a new activity to the family schedule. It is owned by this user and (by default) shared with co-parents. Provide childName to attach it to a child. Confirm details with the user before calling.",
    {
      title: z.string().describe("Activity title, e.g. 'Swimming lesson'."),
      date: z.string().describe("Date, ISO YYYY-MM-DD."),
      startTime: z.string().optional().describe("Start time 'HH:MM' (24h). Omit for all-day."),
      endTime: z.string().optional().describe("End time 'HH:MM' (24h)."),
      childName: z.string().optional().describe("Child this activity is for, by name."),
      location: z.string().optional().describe("Location / venue."),
      notes: z.string().optional().describe("Extra notes."),
      shared: z.boolean().optional().describe("Share with co-parents (default true)."),
    },
    async (args) => {
      let childId: string | undefined;
      if (args.childName) {
        const resolved = await kivity.findChildIdByName(args.childName);
        if (!resolved) {
          return {
            content: [
              {
                type: "text",
                text: `No child named "${args.childName}" was found. Use list_children to see valid names.`,
              },
            ],
          };
        }
        childId = resolved;
      }
      const created = await kivity.createActivity({
        title: args.title,
        date: args.date,
        startTime: args.startTime,
        endTime: args.endTime,
        childId,
        location: args.location,
        notes: args.notes,
        isShared: args.shared ?? true,
      });
      const label = formatActivity({ ...created, childName: args.childName ?? null });
      return { content: [{ type: "text", text: `Created activity:\n${label}` }] };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Logs go to stderr so they never corrupt the stdio JSON-RPC stream.
  console.error("Kivity MCP server running on stdio.");
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Kivity MCP server failed to start: ${message}`);
  process.exit(1);
});
