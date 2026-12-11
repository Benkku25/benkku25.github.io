import {reconcile} from './invoice.mjs';

export function readReport(raw) {
  const report = JSON.parse(raw);
  const result = reconcile(report);
  const {events, suggestions = []} = report;
  const id = value => typeof value === 'string' && /^[A-Z0-9-]{1,48}$/.test(value);
  if (report.scope === 'recovered_confirmation') {
    const registered = report.invoice_status === 'registered';
    const statuses = ['registered', 'proposed', 'unavailable', 'conflict'];
    if (report.bookings.length !== 1 || !id(report.bookings[0].request_id) ||
        !statuses.includes(report.invoice_status) || events.length || 'metrics' in report ||
        (registered ? result.status !== 'matched' : report.invoices.length !== 0)) {
      throw Error('Inconsistent recovered confirmation.');
    }
    return report;
  }
  if ('scope' in report || 'invoice_status' in report || !events.length || events.length > 3000 ||
      events.some(event => !id(event?.request_id) || typeof event.type !== 'string') ||
      !Array.isArray(suggestions) || suggestions.some(row => !id(row?.request_id)
        || !['staff','booking','policy'].includes(row.queue))) {
    throw Error('Invalid event history or suggestions.');
  }
  return report;
}

// Apply an exception to a working copy. Original records remain unchanged.
export function inspect(report, fault='') {
  const bills=report.invoices.map(row=>({...row}));
  if (fault && !bills.length) throw Error('No invoice to change.');
  if (fault==='duplicate') bills.push({...bills[0]});
  else if (fault==='amount') bills[0].amount_minor++;
  else if (fault==='missing') bills.shift();
  else if (fault) throw Error('Unknown experiment.');
  return reconcile({...report,invoices:bills});
}

export function history(report, id) {
  const rows=report.events.filter(row=>row.request_id===id);
  return rows.map(e=>{
    const terms=e.room+' · '+e.currency+' '+Number(e.amount_minor)/100;
    const descriptions=new Map([
      ['quoted',['Offer '+e.attempt,terms+' at '+e.slot]],
      ['competing_booking',['Another group took '+e.room,e.slot,'warning']],
      ['approved',['Approved · '+terms,e.source==='operator'?'Operator decision':'Recorded fixture decision']],
      ['conflict',['Room unavailable',e.reason,'warning']],
      ['declined',['Declined · '+terms,'No reservation']],
      ['response_lost',['Confirmation interrupted','Command '+e.command_id,'warning']],
      ['service_restarted',['Calendar process restarted','Same SQLite database']],
      ['receipt_recovered',['Receipt recovered',e.booking_id]],
      ['retry_replayed',['Retry returned receipt',e.booking_id]],
      ['booked',['Booked · '+terms,e.booking_id]],
      ['invoice_exported',['Invoice exported',e.invoice_id+' · '+e.currency+' '+Number(e.amount_minor)/100]],
      ['duplicate_skipped',['Duplicate request skipped','No second booking']],
      ['policy_cited',['Policy '+e.clause_id,e.text]],
      ['policy_withheld',['No reliable answer',e.reason,'warning']],
      ['clarify',['Ask the customer',e.reason,'warning']],
      ['rejected',['Proposal rejected',e.reason,'warning']],
      ['handoff',['Speak to the studio team',e.reason,'warning']],
    ]);
    return descriptions.get(e.type) || [e.type,e.reason || ''];
  });
}
