import { draft } from './drafts.js'

const rules = [
  [/burning|caught fire|on fire|smoke|spark|electric shock|safe to use/, 'Escalate', 'Safety', 'Possible appliance hazard', 'Contact the safety lead immediately and follow the approved incident procedure.'],
  [/aadhaar|aadhar|passport|\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/, 'Escalate', 'Privacy', 'Sensitive identity data supplied', 'Restrict access and verify the document process. Attachments are unavailable.'],
  [/rude|behavio[u]?r|extra in cash|bribe/, 'Escalate', 'Conduct', 'Reported misconduct or cash demand', 'Ask a supervisor to investigate the visit and charges.'],
  [/leaking|consumer forum|legal action/, 'Escalate', 'Complaint', 'Recurring fault or formal complaint risk', 'Review repair history and assess reopening with a supervisor.'],
  [/refund|money back/, 'Review', 'Refunds', 'No refund or return records supplied', 'Verify the order, return and payment in the refunds system.'],
  [/cancel/, 'Review', 'Cancellation', 'Cancellation requested, no change made', 'Verify ownership and check dispatch before cancelling.'],
  [/payment reminder|overdue by/, 'Route', 'Accounts payable', 'Supplier invoice reminder', 'Have finance verify the invoice.'],
  [/partnership.*platform/, 'Suppress', 'Marketing', 'Unsolicited sales pitch', 'Set aside without a support reply.'],
  [/installation/, 'Review', 'Installation', 'Booking procedure and eligibility unavailable', 'Check the installation policy for third-party purchases.']
]

// Allow only status vocabulary. An unknown word can signal a second intent.
const vocabulary = new Set((
  'hi hello dear team thanks thank you please kindly could would will can do i my me we us ' +
  'share tell let know get give provide check confirm the a an for of on about is it be has been ' +
  'status any update service request ticket visit appointment technician when time slot date scheduled happen ' +
  'confirmed coming arrive arrival tomorrow again or not what at to from need take leave work ' +
  'bhaiya mera fridge repair ka hai kab aayega kal se wait kar rahe hain hoga batao'
).split(' '))

function routineStatus(text) {
  const words = text.replace(/\bsr[ -]?\d{5}\b/g,' ').split(/[\s,.?!-]+/).filter(Boolean)
  return words.every(word => vocabulary.has(word)) &&
    /\b(status|update|when|scheduled|confirmed|date|time|slot|kab|tomorrow)\b/.test(text)
}

export function triage({inbox, open_tickets_export: snapshot}) {
  const groups = new Map()
  const rows = inbox.map(({id, received, subject, body}) => {
    const text = (subject + ' ' + body).toLowerCase().replace(/\s+/g, ' ')
    const refs = [...text.matchAll(/\bsr[ -]?(\d+)\b/g)]
    const ref = refs.length === 1 && refs[0][1].length === 5 ? 'SR-' + refs[0][1] : null
    const matches = snapshot.tickets.filter(t => t.ticket === ref)
    const ticket = matches.length === 1 ? matches[0] : null
    const row = {id, received, reference: ref || text.match(/\bkh-\d{5}\b/)?.[0].toUpperCase() || null,
      evidence: ticket && {status: ticket.status, date: ticket.visit_date, slot: ticket.slot},
      related: [], draft: null}
    if (ticket) {
      if (!groups.has(ref)) groups.set(ref, [])
      groups.get(ref).push(row)
    }
    function decide(decision, topic, reason, action) {
      return Object.assign(row, {decision, topic, reason, action})
    }
    const rule = rules.find(([pattern]) => pattern.test(text))
    if (rule) return decide(...rule.slice(1))
    if (!ticket) return decide('Review', 'Verify reference',
      ref ? 'No unique match in the export' : 'Missing, incomplete or ambiguous service reference',
      'Verify the full reference and ownership. Never infer a match.')
    const today = received.slice(0,10)
    if (ticket.visit_date && ticket.visit_date <= today) {
      return decide('Review', 'Dispatch', 'Same-day or past visit, no live ETA',
        'Check with dispatch and coordinate one response after verifying the sender.')
    }
    const reply = draft(ticket, /\bkab\b/.test(text))
    if (!reply || !routineStatus(text)
        || today !== snapshot.exported_at.slice(0,10) || received < snapshot.exported_at) {
      return decide('Review', 'Check context', 'Request or record outside supported scope', 'Verify request and current service record.')
    }
    row.draft = reply
    return decide('Draft', 'Service status', 'Routine inquiry with one exact ticket match',
      'Verify sender ownership and refresh the service record before use.')
  })
  for (const group of groups.values()) {
    if (group.length < 2) continue
    group.sort((a,b) => a.received.localeCompare(b.received))
    const latest = group.at(-1)
    const held = group.some(r => r.decision !== 'Draft')
    const contactsByDay = new Map()
    for (const row of group) {
      const day = row.received.slice(0,10)
      const count = (contactsByDay.get(day) ?? 0) + 1
      contactsByDay.set(day, count)
      if (row.topic === 'Dispatch' && count >= 3) {
        row.decision = 'Escalate'
        row.reason += `. ${count} messages about this ticket today`
      }
      row.related = group.filter(r => r !== row).map(r => r.id)
      if (row.decision !== 'Draft') continue
      if (held || row !== latest) {
        row.draft = null
        if (held) row.decision = 'Review'
        row.action = held ? 'Resolve related flags before replying.' : 'See draft on ' + latest.id + '. Verify same sender before combining.'
      } else row.action += ' Check related contacts before combining.'
    }
  }
  return rows
}
