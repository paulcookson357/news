---
name: The Meridian Broadsheet Verification Protocol
description: Standard operating procedure for verifying The Meridian broadsheet newspaper web app, including Update News live RSS polling, front-page summary curation, section filtering, and on-click live second-search deep-dive synthesis.
---

# The Meridian Broadsheet Verification Protocol

This protocol defines the repeatable end-to-end verification steps for **The Meridian** (`c:\Users\pccoo\Projects\news`).

## 1. Build & Static Checks
1. Run `npx tsc --noEmit` to confirm zero TypeScript errors.
2. Run `npm run lint` to confirm zero ESLint/React Hooks issues.
3. Run `npm run build` to confirm Next.js 16 production compilation succeeds with dynamic API routes (`/api/news/edition`, `/api/news/update`, `/api/news/deep-dive`) and partial-prerendered pages (`/`, `/story/[id]`).

## 2. Live Browser Verification (Chrome DevTools MCP)
1. Start the server (`npm run start` or `npm run dev`) on `http://localhost:3000`.
2. Navigate to `http://localhost:3000` using `chrome-devtools-mcp`.
3. Verify Front Page rendering:
   - Masthead (`THE MERIDIAN`), edition date, wires active count, and `Update News` button are visible.
   - Multi-column broadsheet layout renders real headlines and concise 2–3 sentence summaries without broken HTML entities (`&rsquo;`, `&#39;`, etc.) or console errors.
   - Check desktop (`1440x900`) and mobile (`390x844`) viewports for zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
4. Verify **Update News**:
   - Click `Update News` and confirm `POST /api/news/update` returns `200`, refreshes stories, and renders the live status banner (`Edition refreshed: Polled X of Y free news feeds...`).
5. Verify **Section Navigation**:
   - Confirm `Environment` has been removed from header sections and active dispatches.
   - Switch between `UK Affairs`, `World`, `Business & Economy`, `Science & Tech`, and any active personalised topic tabs and confirm section dispatches render cleanly.
6. Verify **On-Click Second Search & Multi-Source Deep-Dive**:
   - Click any headline to navigate to `/story/[id]`.
   - Confirm `POST /api/news/deep-dive` runs, searches reputable internet outlets, and renders an expanded factual report with inline source attributions, `Key Reported Facts`, and `Sources Acknowledged` with outbound links to original articles.
   - Verify `Re-search Sources` triggers a fresh search without errors.
7. Verify **Thumbs-Up Interest Curation & Recency Weighting**:
   - Confirm each article title on the Front Page and on `/story/[id]` displays an inline thumbs-up icon beside the headline.
   - Click thumbs-up and confirm immediate crimson highlight (`#8B1E24`), `POST /api/news/interests` persistence to Supabase (`meridian_liked_stories`, `meridian_interest_topics`, `meridian_interest_keywords`), and listing in the header `Topics` popover.
   - Confirm recent topics outrank older topics via 45-day half-life decay and promote active custom categories into the header navigation on edition refresh.
8. Verify **Article Timestamps & `/dispatches` Page**:
   - Confirm every rendered story card on the Front Page displays its date and GMT time in `<time>` tags.
   - Confirm the `Latest Dispatches` section links cleanly to `/dispatches`, headlines are ordered strictly latest-first (`publishedAt` descending), and `/dispatches` renders with zero horizontal overflow on mobile (`390x844`), tablet (`768x1024`), and desktop (`1440x900`).
