# Kelvin support inbox pilot

[Open the client note](CLIENT_NOTE.md) · [HTML queue](output/review-queue.html) · [All 24 decisions](output/decisions.json)

Replay one invented inbox locally. **No model API required.** No installation beyond Node.js 22+ with npm. No network calls, email sending or ticket changes.

From the repository root, run `npm start`. Open `output/review-queue.html` in a browser. Run `npm test` for the four guardrail tests.

[Watch the short browser recording](output/demo.webm) (download and open locally if GitHub shows no preview).

## Reading the queue

Start with Safety. Each card includes a message ID for lookup in [the source](client-inbox.json), a reason and a suggested action. Select related IDs to jump between contacts. The JSON preserves input order. For visits due today or earlier, dispatch inquiries escalate from the third message about that ticket on the same day.

| Outcome | Messages |
| --- | ---: |
| Escalate | 5 |
| Review | 8 |
| Draft eligible | 9 |
| Route to finance | 1 |
| Suppress sales pitch | 1 |

Eight distinct drafts cover nine messages. The draft for m12 appears on m22. Related messages share a ticket number only. Verify the sender before combining contacts or disclosing details.

## Try the review workflow

1. Check m11 first. Escalate through the team's existing channel, then mark it reviewed. The page itself never contacts anyone.
2. Open Draft eligible. Edit m05 and approve it for practice. Editing an approved draft resets it to pending. Reject unsuitable drafts or flag any routing error with a reason.
3. Export feedback before closing or reloading. The JSON contains recorded actions, timestamps, original drafts, revisions and notes. Unconfirmed typing is temporary. Use fictional data only.

During a pilot, have a lead review flags and a random sample daily. Track edits, rejections, missed urgent cases and review time. Turn confirmed misses into regression tests before changing rules. Stop expansion on any wrong-customer disclosure or missed safety case.

## At 1,800 emails per week

Assuming five eight-hour days, the team receives 45 messages per hour on average. At two minutes of review per message, that is 60 hours per week across three agents, excluding investigation and follow-up. Measure actual handling times and peaks before promising savings.

For live use, connect a read-only inbox and current ticket lookup, verify sender ownership, deduplicate message IDs and use a shared queue with agent sign-in, access controls and a retained review history. Alert a supervisor on urgent items or failed processing. Start in parallel with existing handling.

Illustrative monthly budget in USD for 7,800 messages (52 weeks divided by 12), assuming existing mail and ticket licenses:

| Item | Assumption | Monthly |
| --- | --- | ---: |
| Model calls | Local rules | $0 |
| Small worker | Budget allowance | $10–25 |
| Storage, backups and monitoring | Budget allowance | $10–35 |
| Agent review | 260 hours at an assumed $10/hour | $2,600 |

Infrastructure totals $20–60/month. Including staff time gives $2,620–2,660/month. These are planning assumptions, not vendor quotes or incremental payroll. Integration work and any new licenses are excluded.

## How it works

- [Triage](src/triage.js) checks risk rules before allowing a draft. Only a unique five-digit service reference can retrieve evidence. Case and separator variations are accepted. No fuzzy matching.
- [Templates](src/drafts.js) use the 07:00 IST snapshot on 11 December 2026. Dates are evaluated at message receipt in the supplied time zone. Same-day visits go to agents. Any held contact blocks drafts for that ticket.
- [Report generation](src/report.js) omits raw subjects and bodies. The original fictional sample is included unchanged. Keep real inboxes and reports out of public repositories.

This is an offline demonstration. English and Hinglish patterns are narrow and can miss unfamiliar risks. Unsupported requests go to review. There is no attachment inspection, sender verification, live dispatch lookup or refund integration. The sample cannot establish weekly savings.

## One thing I'd change

Replace ticket-only grouping with verified customer and conversation IDs. For example, m12 and m22 both cite SR-40099, but the export cannot establish that the same person wrote them. Until then an agent must check the thread.
