import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import type { Booking, Company } from '@/data/types';
import { describeBooking } from '@/lib/booking';
import { formatIsoDay, inr, longRange } from '@/lib/format';
import { quote } from '@/lib/pricing';
import { saveAsPdf } from '@/lib/print-document';
import { companyQuery } from '@/services/queries';

const KIND = { deposit: 'Deposit', full: 'Full payment', balance: 'Balance' } as const;

const esc = (text: string | number) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Booking voucher and payment receipt as a printable HTML page. */
export function voucherHtml(booking: Booking, company: Company) {
  const v = describeBooking(booking);
  const gst = quote(booking.pricePerSeat, booking.seats, 'full').gst;
  const cancelled = booking.status === 'cancelled';
  const rows = (cells: (string | number)[][]) =>
    cells.map((r) => `<tr>${r.map((c, i) => `<td${i === r.length - 1 ? ' class="r"' : ''}>${c}</td>`).join('')}</tr>`).join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title></title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; color: #0F172A; margin: 32px; font-size: 13px; }
  h1 { font-size: 22px; margin: 0; } h2 { font-size: 14px; margin: 24px 0 8px; text-transform: uppercase; letter-spacing: .06em; color: #475569; }
  .brand { color: #1F5BFF; font-weight: 800; letter-spacing: .12em; font-size: 15px; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1F5BFF; padding-bottom: 12px; }
  .code { font-size: 18px; font-weight: 700; text-align: right; } .muted { color: #64748B; }
  .status { display: inline-block; padding: 2px 10px; border-radius: 999px; font-weight: 600; font-size: 12px;
    background: ${cancelled ? '#FDECEC' : '#E6F6EF'}; color: ${cancelled ? '#B42318' : '#067647'}; }
  table { width: 100%; border-collapse: collapse; } td { padding: 6px 0; border-bottom: 1px solid #E2E8F0; vertical-align: top; }
  td.r { text-align: right; } .total td { font-weight: 700; border-bottom: none; }
  .foot { margin-top: 32px; font-size: 11px; color: #64748B; line-height: 1.5; }
</style></head><body>
  <div class="head">
    <div><div class="brand">${esc(company.brand.toUpperCase())}</div><h1>${esc(v.trip.title)}</h1>
      <div class="muted">${esc(longRange(v.start, v.end))} · by ${esc(v.organiser.name)}</div></div>
    <div><div class="code">${esc(booking.id)}</div><div style="text-align:right;margin-top:4px">
      <span class="status">${cancelled ? 'Cancelled' : 'Confirmed'}</span></div></div>
  </div>

  <h2>Trip day</h2>
  <table>${rows([
    ['Pickup', `${esc(booking.trip.pickupPoint)}, ${esc(booking.trip.pickupCity)} at ${esc(booking.trip.pickupTime)}`],
    ['Trip leader', booking.departure.leader
      ? `${esc(booking.departure.leader.name)}, +91 ${esc(booking.departure.leader.phone)}`
      : `Shared in the app on ${esc(formatIsoDay(booking.departure.leaderFrom))}`],
  ])}</table>

  <h2>Travellers</h2>
  <table>${rows(booking.travellers.map((t, i) => [`${i + 1}. ${esc(t.name)}${t.isYou ? ' (booked by)' : ''}`, `${esc(t.age)} · ${esc(t.gender)}`]))}</table>

  <h2>Payment receipt</h2>
  <table>
    ${rows([[`Trip price (${booking.seats} × ${esc(inr(booking.pricePerSeat))})`, esc(inr(booking.total))], ['of which GST at 5%', esc(inr(gst))]])}
    ${rows(booking.payments.map((p) => [`${KIND[p.kind]} paid on ${esc(formatIsoDay(p.date))}${p.method ? ` by ${esc(p.method)}` : ''}`, esc(inr(p.amount))]))}
    ${cancelled
      ? rows([['Refund', esc(inr(booking.refund ?? 0))]])
      : `<tr class="total"><td>${v.balance > 0 ? `Balance due by ${esc(formatIsoDay(booking.summary.balanceDueDate))}` : 'Fully paid'}</td><td class="r">${esc(inr(v.balance))}</td></tr>`}
  </table>

  <div class="foot">
    Paid to ${esc(company.legalName)} on behalf of ${esc(v.organiser.name)}. This is a computer-generated receipt and needs no signature.
    Cancellation and refunds follow the ${esc(company.brand)} cancellation policy shown in the app.
    Help: ${esc(company.supportEmail)}. Generated ${esc(new Date().toLocaleDateString('en-IN'))}.
  </div>
</body></html>`;
}

export function downloadVoucher(booking: Booking, company: Company) {
  return saveAsPdf(voucherHtml(booking, company), `${company.brand} booking ${booking.id}`);
}

/** Downloads a booking's voucher, loading the company details first if they aren't cached. */
export function useDownloadVoucher() {
  const queryClient = useQueryClient();
  return useCallback(
    async (booking: Booking) => downloadVoucher(booking, await queryClient.fetchQuery(companyQuery)),
    [queryClient],
  );
}
