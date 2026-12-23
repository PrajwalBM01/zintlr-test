# Team credit allocation

A Next.js dashboard where a manager can search team members, invite colleagues, and distribute six types of credits. Each credit type has its own budget. The demo opens as Alex Morgan, manager of a six-person team.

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
| [app/page.tsx](app/page.tsx) | Fetches the team, handles loading and retry, and sends updates to the API for both sections. |
| [team-section.tsx](components/dashboard/team-section.tsx) | Displays members and invites and handles invitation actions. |
| [credit-section.tsx](components/dashboard/credit-section.tsx) | Handles allocation search, draft edits, validation, and Save and Cancel. |
| [app/api/team/route.ts](app/api/team/route.ts) | Reads the team on GET and validates changes on POST before saving them. |
| [data/team.json](data/team.json) | Stores members, invites, purchased credits, past usage, and saved settings. |
| [lib/team.ts](lib/team.ts) and [lib/allocation.ts](lib/allocation.ts) | Define the data types and the credit calculations used by the page and the API. |
| [lib/allocation-store.ts](lib/allocation-store.ts) | Holds the two draft allocation settings in Zustand. |
| [components/](components/) | Contains the sidebar and reusable UI elements such as the table, switch, skeleton, and toast. Tailwind styles are configured in [app/globals.css](app/globals.css). |

## State and saving

The page keeps the last team returned by the API as its saved snapshot. While the manager works, three kinds of draft data matter:

- **Settings.** We chose Zustand because two settings need only a small typed store. Components can select `enabledDraft` (allocation editing) or `accessDraft` (access to shared credits) and update them with setter actions. Each starts at `null`, meaning “use the saved setting.” A draft of `false` means the manager explicitly turned the switch off.
- **Cell edits.** The allocation section owns the text in open editors (`inputs`) and the numeric changes accepted with **cell Save** (`staged`). Keeping input text lets someone clear a field while typing. **Cell Cancel** returns that cell to its previous value.
- **Page changes.** **Page Save** sends the staged edits, removals, and changed settings to the API as one batch. On success, the page uses the returned snapshot, clears the drafts, logs the payload, and shows a toast. **Page Cancel** clears all drafts and restores the saved view.

Search text, tabs, and dialog visibility use local React state because each belongs to one section. Totals are calculated from the balances each time the data changes.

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

With the included Lookup/IDs balances, the team purchased **8,000** credits, assigned **5,670** to members, and recorded **250** used by former members. That leaves **2,080 unallocated**.

1. Open Maya Chen’s Lookup/IDs editor. She has **725 allocated**, **625 used**, and **100 left**.
2. Change **LEFT** to **200**. Her proposed allocation becomes **825**. Unallocated drops by 100 to **1,980**. Team remaining stays at **4,945** because assigning credits does not spend them.
3. Search for Priya, then clear the search. Maya’s editor still shows **200**. Click **cell Save** to stage it. Finish with **page Cancel** to restore the starting values, or **page Save** to persist them.

LEFT must be a whole number of zero or more. The page shows an inline error if the proposed edits exceed the pool. The API also checks the batch against the latest saved data before writing it.

### What the switches control

- **Team credit allocation** enables or locks the table’s editing controls.
- **Unallocated credits access** lets the manager decide whether members can draw from the shared pool after exhausting their personal allocation. When enabled, each member’s usable balance is **personal credits left + unallocated credits for that type**. When disabled, it is **personal credits left**. The tooltip shows the breakdown. Every member sees the same shared pool, so adding their usable balances together would count those shared credits multiple times.

## Assumptions and trade-offs

The JSON file keeps the demo easy to run and inspect. Saves require a writable, persistent filesystem. The API queues writes within one server process and replaces the file after validation. The demo uses the seeded current user for role checks. Resetting an allocation releases unused credits, and removing a member from allocation keeps their team membership and past usage.

With more time, I would add automated tests for the pool limits and the edit–search–clear workflow. For a production deployment, I would use a transactional database and identify the current user through an authenticated session.
