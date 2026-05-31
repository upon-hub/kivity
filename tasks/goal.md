# Kivity — Product Goal & Value Position

**Owner:** TSM @ ThinkIT (system integrator, not programmer)
**Last set:** 2026-05-31
**North-star horizon:** keep it lightweight, no new app to download, parents live in the tools they already use.

---

## 1. The one question that decides everything

> *"In a world where a parent can just talk to their phone's AI, why does Kivity need to exist?"*

**Answer — the durable value position:**

A personal AI assistant is **single-account**. It only knows what its owner tells it.
It does **not** know what the *other* parent just rescheduled, what the coach changed,
what the school emailed to the *other* household, or what the kid agreed to.

> **Your AI is only as good as the data it can see. In family logistics the data lives in
> other people's heads and other people's apps. Kivity is the neutral shared source of
> truth that makes every family member's own AI actually correct.**

No personal AI can be that, structurally — because personal AI is bound to one person's
account and one person's trust boundary. Co-parenting coordination is inherently
multi-party and low-trust. That is the moat.

## 2. What Kivity is (and is NOT)

Kivity is **three things and nothing else**:

1. **System of record** — the single shared truth for a child's life across two households
   (schedule, activities, who-has-the-kid-when, the agreements around them).
2. **Protocol-native, not app-native** — push that truth OUT into the tools people already use:
   - **ICS / calendar feed** → Apple Calendar, Google Calendar, Android. (No app. Native reminders.)
   - **Chrome extension** (later) → lightweight surface.
   - **MCP server** → each parent's OWN AI (ChatGPT / Claude / Gemini / Apple Intelligence)
     reads and writes Kivity. We do not build the chatbot; we feed everyone's chatbot the same truth.
3. **Neutral coordination between people who don't share an account** (co-parents first).

Kivity is **NOT**: a generic calendar (Google/Apple/Cozi own that, free), and **NOT** an
in-app chatbot wrapper of someone else's model (no moat, the model provider eats it).

## 3. Target user (in priority order)

1. **Co-parents** managing shared custody — highest pain, already pay (OurFamilyWizard ~US$100–150/yr/parent, heavy, app-locked, dated). Our wedge: lightweight, syncs into existing tools, your own AI reads it.
2. Single parents juggling multiple kids' activities.
3. Extended caregivers (grandparents, babysitters) — read-only feed.

## 4. The evaluation lens (score every feature 0–2 on each — the "ruler")

1. **Anti-wrapper:** Can the parent's own AI already do this alone? *If yes → don't build it.*
2. **Multi-party:** Does it require coordinating ≥2 people who don't share an account? *If yes → defensible.*
3. **System-of-record:** Does it create a durable shared record someone would pay not to lose?
4. **Invisible:** Can the user get the benefit WITHOUT opening a new app? (ICS / AI / extension)
5. **Compounding:** Does it get more valuable with more time, data, and people on it?

**Kill rule:** high on #1 + low on #2/#3 = commodity. Cut it.

## 5. MVP scope (this build)

Two deployable pieces, both built to the existing live stack (Vercel serverless + Supabase Postgres):

- **Feature A — Calendar Sync Feed (ICS):** a per-user secret URL that publishes the parent's
  children's activities (own + co-parent-shared) as a live iCalendar feed. Subscribe once in
  Apple/Google/Android calendar → auto-syncs forever, no app, and the native calendar fires the
  reminders (VALARM) — zero push infrastructure needed. *Hits #2, #3, #4, #5.*
- **Feature B — Kivity MCP Server:** a standalone, self-hostable server that exposes the same
  shared truth to any personal AI assistant (read children/activities, find conflicts, add an
  activity). Deployable on a VPS / Ubuntu / Azure / Docker. *Hits #1-defeat, #2, #3, #5.*

Out of scope for MVP (later): Chrome extension, two-way CalDAV write-back, school integrations.

## 6. Deferred / next bets

- Chrome extension (thin surface over the same feed + MCP).
- Two-way CalDAV so edits in Apple/Google flow back.
- Caregiver read-only scoped links.
- Niche go-to-market to separated parents undercutting OurFamilyWizard.
