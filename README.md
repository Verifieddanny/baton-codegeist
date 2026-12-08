# Baton

**Handovers that don't drop context.** A Forge app for Jira and Confluence, with a Rovo agent and an MCP server.

Every December, half a team goes on leave at once. Work gets "handed over" in a rushed Slack message. Then three things go wrong:

- Due dates land in the gap.
- Questions people asked the absent owner sit unanswered.
- Whoever inherits an issue has none of the context.

Baton turns a handover into a two-minute, reviewable step:

1. **Read** everything the person owns in Jira.
2. **Rank** each item by how risky it is to leave behind, and say why.
3. **Suggest** who should take each item, based on who has really worked on it.
4. **Pass the baton.** Reassign each issue, post a handover note that @mentions the new owner and carries the reasons, and publish a Confluence handover page.

Nothing in Jira changes until a person clicks the button or says yes to the agent.

---

## Where it lives

| Surface | Module | What it does |
|---|---|---|
| **Handover desk** | `jira:globalPage` | Build a pack for yourself or a teammate, review it lane by lane, change successors, add a handwritten note, then pass the baton. Also has *Left to me* and *Who knows*. |
| **Baton trail** | `jira:issuePanel` | On any issue: who holds it now, every handover with its note, and questions still waiting on the assignee. |
| **Baton agent** | `rovo:agent` | "I'm off Dec 20 to Jan 5, prep my handover." It briefs you, asks before acting, then passes the baton. |
| **MCP server** | `rovo:mcp` | The same five actions as tools for Claude, Cursor or any MCP client, at `https://mcp.atlassian.com/forge/<appId>`. |
| **Confluence page** | REST v2 | A handover page per pack: stats, successors and each item's note. |

## Architecture

```mermaid
flowchart LR
  subgraph Jira["Jira Cloud"]
    GP["Handover desk<br/>jira:globalPage"]
    IP["Baton trail<br/>jira:issuePanel"]
  end
  subgraph Rovo["Rovo"]
    AG["Baton agent<br/>rovo:agent"]
  end
  EXT["External MCP clients<br/>Claude · Cursor"] --> MCP["rovo:mcp<br/>Baton handovers"]

  GP -- "@forge/bridge invoke" --> RES["resolver<br/>src/index.js"]
  IP -- invoke --> RES
  AG --> ACT["5 actions<br/>prepare-handover · pass-baton<br/>what-was-left · who-knows · issue-trail"]
  MCP --> ACT

  RES --> SVC["service.js"]
  ACT --> SVC
  SVC --> ENG["engine.js<br/>pure scoring and matching"]
  SVC --> RND["render.js<br/>ADF comment · Confluence storage"]
  SVC --> J["jira.js<br/>api.asUser()"]
  SVC --> KV[("Forge KVS<br/>packs · indexes · trails")]
  J --> JAPI["Jira REST v3<br/>search/jql · assignee · comment"]
  J --> CAPI["Confluence REST v2<br/>spaces · pages"]
```

- Every Atlassian call runs **as the user** (`api.asUser()`), so Baton never sees more than the person using it.
- **No LLM calls.** The scoring, successor matching and handover notes are deterministic and explainable. Rovo provides the conversation.
- `engine.js` is pure and unit-tested. The Custom UI's demo mode runs the **same engine** on fixtures.

## How a handover flows

```mermaid
sequenceDiagram
  actor Ada as Ada (going away)
  participant UI as Desk or Rovo agent
  participant S as Baton service
  participant J as Jira
  participant K as KVS
  participant C as Confluence

  Ada->>UI: "Off Dec 20 to Jan 5"
  UI->>S: preparePack(who, from, until)
  S->>J: open issues assigned to Ada (with changelog)
  S->>J: issues Ada watches (for @mentions elsewhere)
  S->>J: open-issue counts for candidate successors
  S->>S: score risk · find open questions · rank successors · write notes
  S->>K: save pack (draft)
  S-->>UI: pack: lanes, reasons, successors
  Ada->>UI: tweak successors, add notes, "Pass the baton"
  UI->>S: passBaton(pack, assignments, notes, space)
  loop each included item
    S->>J: assign to successor
    S->>J: ADF handover comment @mentioning them
    S->>K: append to the issue's trail · index for "left to me"
  end
  S->>C: create the handover page
  S->>K: pack status passed, with results
  S-->>UI: results and page link
```

## How risk is scored

Each open issue gets a 0 to 100 score, and the UI shows every reason behind it:

| Signal | Points |
|---|---|
| Priority (Highest to Lowest) | 30 → 2 |
| Overdue | +35 |
| Due while you're away | +30 |
| Blocks other open work | +15 each (max 2) |
| Waiting on another issue | +5 |
| Unanswered @mention of the owner | +10 each (max 2) |
| Nobody else has touched it | +20 |
| In progress | +10 |
| Quiet for more than 14 days | +5 |

The score sets the lane:

- **60 or more:** hand over first.
- **35 or more:** needs a clear note.
- **Below 35:** safe to park.

A question counts as **unanswered** when the owner is @mentioned in a comment and has not commented on that issue since.

**Successors** are ranked per item:

1. Collaboration on the issue: comments 2, edits 1, reporter 1.5, watching 0.5.
2. Familiarity with the project: +0.75 per item.
3. Load: −1.5 per item already given in this pack, −0.15 per open issue they own.

The riskiest items pick first, so one person doesn't receive everything.

## Install on your site

**[Install Baton on your Atlassian site →](https://developer.atlassian.com/console/install/2636bcbd-7248-482f-a888-327b0fa60019?signature=AYABeF70MDpOIZxboR5LTePhYgMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBKg473A53u2MfLRVdwxaLXgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDHWQa1cozkD98opOvQIBEIA7J0TLOlyXy%2BnSdjQCLFVxTT1IgORpgJur9ugCmvzNi1Q%2Fh3p0hTet09vHqeSITu3n%2FX1im8Vr4DP3ExYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGbLd4FGoRSRyAkyAofKYVpAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMF%2FDnvMt1QST%2BHXVAAgEQgDsrd7rZrJs%2FfEgxM6P6EFoYVW1TypdKuPCjBrWxHHeSrcpj82gJ8xRsKP1q41OofWsu0huKtXZAwk3G9AAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVrbK08EEWBHoAtNYfqQv1YAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwTbSGYu0xZrHuih30CARCAO2MUdPDHh%2FCyhf7HFsHQ2Dm5rH6YkBSYn1JXteS8TYw6NdjaqyZSUVzm%2BfnRrADwvHaRbAD%2FteMuYI64AgAAAAAMAAAQAAAAAAAAAAAAAAAAAFJ5RQ4FrJgUFXAN01XjVaz%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJtf%2FfrARo2ewuXh24YnDsvYlWSBX5zauZAjG6eDjWF%2B%2BFEcL2R%2BIBYdf2IgHr%2BOtIYmh%2B61322y%2BrjRoUiDUCY9bo%3D&product=jira&product=confluence)**

1. Open the link above, pick your Jira Cloud site and approve the permissions. Add Confluence on the same site too if you want handover pages.
2. In Jira, open **Apps → Baton**.
3. On **Hand over**, keep yourself as the person going away, pick **Festive break** and click **Build the handover pack**.
4. Change a successor or add a note, pick a Confluence space, then click **Pass the baton**.
5. Open one of the issues: the **Baton trail** panel shows the handover and its note.
6. In Rovo chat, pick the **Baton** agent and try "I'm off Dec 20 to Jan 5, prep my handover" or "Who knows about payouts?"

Works best when you own 4 to 6 open issues with a mix of due dates, priorities and comments from a teammate.

## Run it

**Requirements:** Node 22.23+ / 24.22+ for Forge CLI 16, an Atlassian Cloud developer site with Jira and Confluence, and Rovo turned on for the agent.

```bash
npm install
cd static/desk && npm install && npm run build && cd ../..
forge register        # writes app.id into manifest.yml
forge deploy
forge install --product jira
forge install --product confluence
```

The `confluence` install uses the same site and is optional. It enables the handover page.

To use the MCP server from Claude, Cursor or another external client, an org admin enables it in **Atlassian Administration → Apps → Connected apps → Baton → MCP**.

### Demo mode, no Jira needed

```bash
cd static/desk && npx vite
```

Then open these URLs:

- `http://localhost:5173/?demo` for the desk.
- `http://localhost:5173/?demo&module=baton-trail&issue=PAY-214` for the issue panel.

Demo mode runs the real engine against a fictional payments team.

### Tests

```bash
npm test
```

## Project layout

```
manifest.yml               modules, actions, scopes
src/index.js               resolver + Rovo/MCP action handlers
src/lib/engine.js          scoring, open questions, successors, notes (pure)
src/lib/normalize.js       Jira JSON + ADF → plain issue objects
src/lib/render.js          ADF handover comment, Confluence storage page
src/lib/jira.js            Jira/Confluence REST via api.asUser()
src/lib/store.js           KVS packs, indexes, trails
src/lib/service.js         prepare, pass, inherited, who-knows, trail
resource/agent/prompt.txt  Rovo agent instructions
static/desk/               Custom UI (React 19, Vite, GSAP, HugeIcons)
test/                      node:test unit tests
```

## Permissions

| Scope | Why |
|---|---|
| `read:jira-work` | Read the issues being handed over |
| `write:jira-work` | Reassign and comment |
| `read:jira-user` | Search people and resolve successors |
| `storage:app` | Store packs and trails |
| `read:space:confluence`, `read:page:confluence`, `write:page:confluence` | Publish the handover page |
