import { jsPDF } from 'jspdf'

const money = (value) => value == null ? 'Unavailable' : `PHP ${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const printable = (value) => String(value ?? '').replace(/[\u2010-\u2015]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u20b1/g, 'PHP ')

export function createItineraryPdf({ preferences = {}, itinerary, siteName = 'Travel Osmena' }) {
  if (!itinerary || !Array.isArray(itinerary.stops)) throw new Error('Generate an itinerary before downloading a PDF.')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const margin = 18
  const width = 174
  const bottom = 276
  let y = 0

  function pageHeader() {
    doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(15, 105, 95)
    doc.text(printable(siteName), margin, 15)
    doc.setDrawColor(210, 226, 220).line(margin, 20, 192, 20)
    y = 29
  }
  function ensureSpace(height) {
    if (y + height > bottom) { doc.addPage(); pageHeader() }
  }
  function text(value, { size = 10, bold = false, color = [42, 64, 62], gap = 3 } = {}) {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color)
    const lines = doc.splitTextToSize(printable(value), width)
    const lineHeight = size * 0.46
    for (const line of lines) {
      ensureSpace(lineHeight)
      doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color)
      doc.text(line, margin, y)
      y += lineHeight
    }
    y += gap
  }
  function heading(value) {
    ensureSpace(23)
    y += 4
    text(value, { size: 13, bold: true, color: [15, 105, 95], gap: 5 })
  }

  doc.setProperties({ title: printable(itinerary.title || 'Travel itinerary'), subject: 'Personalized travel itinerary', creator: siteName })
  pageHeader()
  text(itinerary.title || 'Your travel itinerary', { size: 21, bold: true, gap: 6 })
  text(`${itinerary.day?.label || 'Day 1'} | ${itinerary.day?.date || preferences.travel_date || ''}`, { size: 12, bold: true })
  text(`${preferences.travelers || 1} traveler(s) | ${preferences.start_time || ''} - ${preferences.end_time || ''} | ${preferences.pace || 'balanced'} pace`)
  text(`Starting point: ${preferences.starting_location || 'Not specified'}`)
  text(`Transport: ${preferences.transportation || 'Not specified'} | Travel group: ${preferences.companion || 'Not specified'}`)
  if (preferences.interests?.length) text(`Interests: ${preferences.interests.join(', ')}`)
  if (preferences.accessibility) text(`Accessibility: ${preferences.accessibility}`)
  if (preferences.budget !== '' && preferences.budget != null) text(`Requested budget: ${money(preferences.budget)}`)

  if (itinerary.adjustments?.length) {
    heading('Planning notes')
    itinerary.adjustments.forEach((note) => text(note))
  }
  heading('Your schedule')
  itinerary.stops.forEach((stop) => {
    ensureSpace(26)
    text(`${stop.start || ''} - ${stop.end || ''} | ${stop.title || 'Stop'}`, { bold: true, size: 11 })
    if (stop.duration_minutes != null) text(`${stop.duration_minutes} minutes | ${stop.type === 'destination' ? 'Destination' : stop.type || 'Stop'}`, { size: 9 })
    if (stop.description) text(stop.description)
    if (stop.address) text(`Address: ${stop.address}`)
    if (stop.activities?.length) text(`Activities: ${stop.activities.join(', ')}`)
    if (stop.type === 'destination') text(`Entrance fees: ${money(stop.estimated_cost)}`)
    if (stop.recommendation?.reasons?.length) text(`Why this stop: ${stop.recommendation.reasons.join('; ')}`, { size: 9 })
    y += 3
  })

  heading(`Cost estimate for ${preferences.travelers || 1} traveler(s)`)
  const budget = itinerary.budget || {}
  text(`Entrance fees: ${money(budget.entrance_fees)}`)
  text(`Transport: ${money(budget.transportation)}`)
  text(`Food and drinks: ${money(budget.food_and_drinks)}`)
  text(`Total verified costs: ${money(budget.total)}`, { size: 12, bold: true })
  text('Only verified entrance fees are included. Transport and meal prices are unavailable.', { size: 9 })

  if (itinerary.alternatives?.length) {
    heading('Alternative destinations')
    itinerary.alternatives.forEach((place) => text(`${place.name} | ${place.visit_minutes} minutes | Entrance fee: ${money(place.entrance_fee)}`))
  }
  heading('Before you go')
  text('Travel times, weather, schedules, and prices can change. Confirm official advisories and destination details before leaving.', { size: 9 })

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page).setFont('helvetica', 'normal').setFontSize(8).setTextColor(100, 120, 115)
    doc.text(`Travel itinerary | Page ${page} of ${pages}`, margin, 287)
  }
  return doc
}
