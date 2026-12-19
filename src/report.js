import {review} from './review.js'
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const labels = {Escalate:'Escalations', Review:'Human review', Draft:'Draft eligible', Route:'Internal routing', Suppress:'No reply'}

function card(r) {
  const e = r.evidence
  const evidence = [r.reference,e?.status?.replaceAll('_',' '),e?.date,e?.slot].filter(Boolean).map(esc).join(' · ')
  return `<article id="${esc(r.id)}">
    <small>${esc(r.id)} &nbsp; / &nbsp; ${esc(r.received.slice(11,16))} IST</small>
    <h3>${esc(r.topic)}</h3>
    <strong>${evidence}</strong>
    <p>${esc(r.reason)}. ${esc(r.action)}</p>
    ${r.related.length ? 'Related '+r.related.map(id=>`<a href="#${esc(id)}">${esc(id)}</a>`).join(' · ') : ''}
    ${r.draft ? `<label>Proposed reply<textarea rows="5">${esc(r.draft)}</textarea></label>` : ''}
    <label>Review note<input placeholder="Reason for rejection or correction"></label>
    ${r.draft ? '<button>Approve draft</button> <button>Reject</button>' : '<button>Reviewed</button>'}
    <button>Flag correction</button>
    <output aria-live="polite">Pending</output>
  </article>`
}

export function render({mode,snapshot,rows}) {
  const groups = Object.entries(labels).map(([key,label])=>({
    key,label,items:rows.filter(r=>r.decision===key).sort((a,b)=>Number(b.topic==='Safety')-Number(a.topic==='Safety'))
  }))
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kelvin | Inbox review</title>
<style>
body{margin:0;background:#f3f5f5;color:#183341;font:16px/1.5 system-ui}
header{background:#123343;color:white;padding:34px 6%}
main,header div{max-width:1060px;margin:auto}main{padding:0 6% 60px}
small{font-weight:700;letter-spacing:.09em;text-transform:uppercase}
h1{font-size:clamp(30px,5vw,48px);margin:8px 0}h3{margin:5px 0}
nav{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0}
a{color:#06645f;font-weight:600}nav a{background:white;padding:10px 14px;border-radius:8px;text-decoration:none}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr));gap:14px}
article{background:white;padding:20px;border:1px solid #dae2e5;border-radius:10px;break-inside:avoid}
article:target{outline:3px solid #12867f}strong,small{font-size:13px}
#Escalate, #Escalate+section small{color:#a33729}
label,output{display:block;font-size:14px;font-weight:600;margin:12px 0}
input,textarea{display:block;box-sizing:border-box;width:100%;font:16px/1.4 system-ui;padding:9px;border-radius:6px;border:1px solid #9cb3b6;margin-top:4px}
button{font:600 14px system-ui;border:1px solid #06645f;border-radius:6px;background:white;color:#06645f;padding:9px;cursor:pointer;margin:3px 0}
button:first-of-type,button:hover{color:white;background:#06645f}
article[data-done]{border-color:#178577;background:#effbf8}
aside{position:sticky;top:0;background:#f3f5f5;padding:6px 0;border-bottom:1px solid #ccdada}
article,h2{scroll-margin-top:84px}
</style><header><div><small>Kelvin &nbsp; / &nbsp; Customer operations</small>
<h1>Inbox review</h1>${esc(mode)}<p>Ticket snapshot &nbsp; ${esc(snapshot.replace('T',' '))}</p></div></header>
<main><nav>${groups.map(g=>`<a href="#${g.key}">${g.items.length} &nbsp;${g.label}</a>`).join('')}</nav>
<b>${rows.length} messages · ${rows.filter(r=>r.draft).length} distinct drafts</b>
<p>Verify ownership and current records before using any draft. Related IDs share a ticket. Sender identity is unavailable. All times are IST.</p>
<p>Practice only. Edits stay in this tab until reload. Export recorded actions before closing. Keep personal data out of notes.</p>
<aside><button id="export">Export feedback</button> &nbsp; <b id="progress">0 of ${rows.length} reviewed</b></aside>
${groups.map(g=>`<h2 id="${g.key}">${g.label}</h2><section>${g.items.map(card).join('')}</section>`).join('')}
</main><script>(${review.toString()})()</script></html>`
}
