import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {triage} from './triage.js'
import {render} from './report.js'

const data = JSON.parse(readFileSync('client-inbox.json','utf8'))
const rows = triage(data)
const report = {mode:'Historical replay • Review only • No emails sent',
  snapshot:data.open_tickets_export.exported_at, rows}
mkdirSync('output',{recursive:true})
writeFileSync('output/decisions.json', JSON.stringify(report,null,2)+'\n')
writeFileSync('output/review-queue.html', render(report))
console.log(rows.length, 'messages |', rows.filter(r=>r.draft).length, 'drafts | No emails sent | output/review-queue.html')
