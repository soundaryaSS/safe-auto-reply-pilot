export function draft({ticket: id, status, visit_date: date, slot}, hindi) {
  let detail
  if (status === 'scheduled' && date && slot) {
    detail = hindi
      ? id + ' ki visit ' + date + ' ko ' + slot + ' IST ke liye scheduled hai.'
      : id + ' is scheduled for ' + date + ', ' + slot + ' IST.'
  } else if (status === 'awaiting_part' && !date && !slot) {
    detail = id + ' is awaiting a part. No visit date is listed.'
  } else if (status === 'unassigned' && !date && !slot) {
    detail = hindi
      ? id + ' ke liye abhi technician assign nahi hua hai. Visit ki date abhi tay nahi hai.'
      : id + ' has no technician assigned or visit date listed.'
  }
  const intro = hindi ? 'Namaste, records ke mutabik ' : 'Hello, our records show that '
  return detail ? intro + detail + '\nKelvin Customer Support' : null
}
