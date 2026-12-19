import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {triage} from '../src/triage.js'
import {render} from '../src/report.js'

const data = JSON.parse(readFileSync('client-inbox.json','utf8'))
const rows = triage(data)
const get = id => rows.find(r=>r.id===id)
function single(body, subject='Status') {
  return triage({...data,inbox:[{...data.inbox[0],body,subject}]})[0]
}

test('ambiguous, missing and multiple IDs never retrieve another record',()=>{
  for (const ref of ['SR-4011','SR-40160','SR-40118 SR-40112']) {
    const row = single(ref+' status please')
    assert.equal(row.evidence,null)
    assert.equal(row.draft,null)
  }
  assert.equal(single('sr 40133 status please').reference,'SR-40133')
})

test('escalations override matches and keep private numbers out of both reports',()=>{
  for (const [id,topic] of Object.entries({m03:'Complaint',m08:'Privacy',m11:'Safety',m15:'Dispatch',m20:'Conduct'})) {
    assert.equal(get(id).topic,topic)
    assert.equal(get(id).decision,'Escalate')
    assert.equal(get(id).draft,null)
  }
  assert.equal(single('SR-40118 status please','Burning smell').decision,'Escalate')
  const output = JSON.stringify(rows)+render({rows,snapshot:'sample',mode:'review'})
  for (const msg of data.inbox) {
    for (const [number] of msg.body.matchAll(/\d[\d ]{10,}\d/g)) assert.ok(!output.includes(number))
  }
})

test('dispatch escalation follows same-day ticket history regardless of wording or input order',()=>{
  const contacts = data.inbox.filter(m=>m.body.includes('SR-40112'))
    .map(m=>({...m,subject:'Update',body:'Any news on SR-40112?'}))
  const replay = inbox => triage({...data,inbox}).map(r=>r.decision)
  assert.deepEqual(replay([...contacts].reverse()),['Escalate','Review','Review'])
  const later = {...contacts[2],received:'2026-12-12T12:22:00+05:30'}
  assert.deepEqual(replay([...contacts.slice(0,2),later]),['Review','Review','Review'])
  const hazard = {...contacts[2],subject:'Burning smell'}
  assert.equal(triage({...data,inbox:[...contacts.slice(0,2),hazard]})[2].topic,'Safety')
})

test('only grounded drafts survive grouping, with no invented dates',()=>{
  assert.deepEqual(rows.filter(r=>r.draft).map(r=>r.id),['m04','m05','m09','m10','m17','m19','m22','m24'])
  assert.deepEqual(get('m12').related,['m22'])
  for (const row of rows.filter(r=>r.draft)) {
    const t = data.open_tickets_export.tickets.find(t=>t.ticket===row.reference)
    assert.ok(row.draft.includes(t.ticket))
    if (t.status==='scheduled') {
      assert.ok(row.draft.includes(t.visit_date) && row.draft.includes(t.slot))
    } else assert.doesNotMatch(row.draft.replace(t.ticket,''),/\d|tomorrow|soon/i)
  }
  assert.match(get('m10').draft,/awaiting a part/)
  assert.match(get('m04').draft,/assign nahi/)
  assert.equal(single('SR-40118 status please and change my address').draft,null)
  assert.ok(single('Could you let me know when my technician is scheduled? SR-40087').draft)
  assert.ok(single('Any update please?', 'Appointment SR-40087').draft)
  assert.equal(single('Please reschedule SR-40087 for tomorrow').draft,null)
  const pair = ['Status SR-40087','Cancel SR-40087'].map((body,i)=>({...data.inbox[i],subject:'Status',body}))
  assert.ok(triage({...data,inbox:pair}).every(row=>!row.draft))
})
