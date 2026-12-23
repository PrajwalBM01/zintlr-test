# Team credit allocation

A Next.js dashboard where a manager can search team members, invite colleagues, and distribute six types of credits. Each credit type has its own budget. The demo opens as Alex Morgan, manager of a six-person team.

## Live demo limitations

On the Vercel demo, you can browse the team, search for a member, and edit a credit allocation to preview how the totals change. **Save** inside a cell stages the edit in your browser. The **Save** button at the bottom of the section tries to update the team file and shows an error. Refreshing the page discards the draft.

The API stores team data in `data/team.json`. Vercel Functions can read this bundled file, but the deployed project files are read-only. This also prevents saving invitations and changes to allocation settings. To try the full workflow and keep your changes after a refresh, [run the app locally](#run-locally), where the API can update the file. [Vercel filesystem documentation](https://vercel.com/docs/functions/runtimes#file-system-support)

## Run locally

Use Node.js 22 and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Next.js runs the page and its API together. The demo data is included in the repository. Run `npm run typecheck` and `npm run lint` to check the project. For a production build, run `npm run build`, then `npm start`.

## Where the code lives

| Path | Responsibility |
| --- | --- |
| [app/layout.tsx](app/layout.tsx) | Wraps the page in the light theme, collapsible sidebar, tooltips, and top-right toast display. |
| [app/page.tsx](app/page.tsx) | Fetches the team, handles loading and retry, and sends updates to the API for both sections. |
| [team-section.tsx](components/dashboard/team-section.tsx) | Displays members and invites and handles invitation actions. |
| [credit-section.tsx](components/dashboard/credit-section.tsx) | Handles allocation search, draft edits, validation, and Save and Cancel. |
| [section-props.ts](components/dashboard/section-props.ts) | Defines the three props both sections receive: `team`, `busy`, and `mutate`. |
| [search-field.tsx](components/dashboard/search-field.tsx) | Provides the reusable search input and the `matches` function. Each section owns its query and chooses which fields to search. |
| [app/api/team/route.ts](app/api/team/route.ts) | Reads the team on GET and validates changes on POST before saving them. |
| [data/team.json](data/team.json) | Stores members, invites, purchased credits, past usage, and saved settings. |
| [lib/team.ts](lib/team.ts) and [lib/allocation.ts](lib/allocation.ts) | Define the data types and the credit calculations used by the page and the API. |
| [lib/allocation-store.ts](lib/allocation-store.ts) | Holds the two draft allocation settings in Zustand. |
| [components/](components/) | Contains the sidebar and reusable UI elements such as the table, switch, skeleton, and toast. Tailwind styles are configured in [app/globals.css](app/globals.css). |

## Follow the data

1. **Open the dashboard.** `DashboardPage` starts with `team = null` and shows a skeleton. Its effect sends `GET /api/team`. The server reads the JSON file and returns the team. If the request fails, Retry starts a new fetch. The effect uses an `AbortController` to cancel an obsolete request during cleanup.
2. **Render both sections.** The parent calls `setTeam(data)`. React passes the same saved team to `TeamSection` and `CreditSection`. The `busy` prop tells them when a write is running. The `mutate` prop is the parent's async function for sending a POST and updating that shared snapshot.
3. **Invite a member.** `TeamSection` reads the dialog fields and calls `mutate` with the `invite` action. The API validates the name, email, and role, checks for duplicates, and records the pending invite. On success the section opens Pending Invites and shows a toast. Accepting or rejecting a department invite uses the same flow with the `respond` action.
4. **Edit allocations.** `CreditSection` previews edits locally. Cell Save stages a numeric allocation. Page Save calls `mutate` with the `credits` action. The API validates the whole batch, writes the file, and returns the updated team. If the save fails, the editor keeps the drafts so the manager can correct them.

## State and saving

The page keeps the last team returned by the API as its saved snapshot. While the manager works, three kinds of draft data matter:

- **Settings.** We chose Zustand because two settings need only a small typed store. Components can select `enabledDraft` (allocation editing) or `accessDraft` (access to shared credits) and update them with setter actions. Each starts at `null`, meaning “use the saved setting.” A draft of `false` means the manager explicitly turned the switch off.
- **Cell edits.** The allocation section owns the text in open editors (`inputs`) and the numeric changes accepted with **cell Save** (`staged`). Keeping input text lets someone clear a field while typing. **Cell Cancel** returns that cell to its previous value.
- **Page changes.** **Page Save** sends the staged edits, removals, and changed settings to the API as one batch. On success, the page uses the returned snapshot, clears the drafts, logs the payload, and shows a toast. **Page Cancel** clears all drafts and restores the saved view.

Search text, tabs, and dialog visibility use local React state because each belongs to one section. Totals are calculated from the balances each time the data changes.

Opening an editor and changing its value are different events. The unsaved notice compares the typed value with the previous balance. A real change also enables the browser's leave-page warning. Saving or discarding all changes clears the warning.

## Why edits survive search

Member search trims spaces and compares the query with name, email, and role without case sensitivity. Both sections have independent search boxes.

An open credit editor is identified by **member ID + credit type**, for example `maya-chen:Lookup/IDs`. Its input lives in the allocation section, above the table rows. Searching for Priya hides Maya’s row, but the section still holds Maya’s input under the same key. Clearing the search restores her editor. The summary and footer always use the full team, even when the search returns zero rows.

## How the credits add up

For each credit type, **Remaining** answers “How much can the team still spend?” and **Unallocated** answers “How much can the manager still assign?”

| Value | Calculation |
| --- | --- |
| Personal credits left | Member allocation − member usage |
| Team consumed | Sum of member usage + credits used by former members |
| Team remaining | Purchased − consumed |
| Unallocated | Purchased − sum of member allocations − credits used by former members |

A member’s allocation already includes the credits they used. Former-member usage is counted separately because those credits were spent before the member left.

### Try one edit

This example uses a snapshot of the demo data. Saving edits changes the starting numbers. For Lookup/IDs, **8,000 purchased − 5,110 allocated − 250 used by former members = 2,640 unallocated**.

1. Open Maya Chen’s Lookup/IDs editor. She has **825 allocated**, **625 used**, and **200 left**.
2. Change **LEFT** to **300**. Her proposed allocation becomes **925**. Unallocated drops by 100 to **2,540**. Team remaining stays at **4,945** because assigning credits does not spend them.
3. Search for Priya, then clear the search. Maya’s editor still shows **300**. Click **cell Save** to stage it. Finish with **page Cancel** to restore the starting values, or **page Save** to persist them.

LEFT must be a whole number of zero or more. The page shows an inline error if the proposed edits exceed the pool. The API also checks the batch against the latest saved data before writing it.

### What the switches control

- **Team credit allocation** enables or locks the table’s editing controls.
- **Unallocated credits access** lets the manager decide whether members can draw from the shared pool after exhausting their personal allocation. When enabled, each member’s usable balance is **personal credits left + unallocated credits for that type**. When disabled, it is **personal credits left**. The tooltip shows the breakdown. Every member sees the same shared pool, so adding their usable balances together would count those shared credits multiple times.

## Assumptions and trade-offs

The JSON file keeps the demo easy to run and inspect. Saves require a writable, persistent filesystem. The API queues writes within one server process and replaces the file after validation. The demo uses the seeded current user for role checks. Resetting an allocation releases unused credits, and removing a member from allocation keeps their team membership and past usage.

With more time, I would add automated tests for the pool limits and the edit–search–clear workflow. For a production deployment, I would use a transactional database and identify the current user through an authenticated session.
