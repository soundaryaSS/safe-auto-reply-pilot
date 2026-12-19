// Embedded in the offline HTML. Keep edits in this tab until explicitly exported.
export function review() {
  const history = []
  const cards = [...document.querySelectorAll('article')]
  const progress = document.querySelector('#progress')
  for (const card of cards) {
    const editor = card.querySelector('textarea')
    const note = card.querySelector('input')
    const state = card.querySelector('output')
    const original = editor?.value
    function record(action) {
      state.textContent = action
      history.push({id:card.id, at:new Date().toISOString(), action,
        note:note.value.trim(), original, revised:editor?.value})
      const done = cards.filter(c=>c.dataset.done).length
      progress.textContent = done + ' of ' + cards.length + ' reviewed'
    }
    function reset() {
      if (card.dataset.done) {
        delete card.dataset.done
        record('Pending recheck')
      }
    }
    editor?.addEventListener('input',reset)
    note.addEventListener('input',reset)
    for (const button of card.querySelectorAll('button')) {
      button.onclick = () => {
        const action = button.textContent
        if (action === 'Approve draft' && !editor.value.trim()) {
          editor.focus()
          return
        }
        if (['Reject','Flag correction'].includes(action) && !note.value.trim()) {
          note.placeholder = 'Add a reason first'
          note.focus()
          return
        }
        card.dataset.done = 'yes'
        record(action === 'Approve draft' ? (original === editor.value ? 'Approved' : 'Approved with edits') : action)
      }
    }
  }
  document.querySelector('#export').onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(history,null,2)],{type:'application/json'}))
    link.download = 'kelvin-feedback.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
}
