<script>
  import QRCode from './QRCode.svelte';
  import { encodePack } from '../share/packs.js';
  let { ticket, onclose } = $props();
  let code = $derived(
    encodePack({
      kind: 'ticket',
      v: 1,
      id: ticket.id,
      show: ticket.showTitle,
      night: ticket.night,
      time: ticket.time,
      seats: ticket.seats,
      issuedAt: ticket.issuedAt
    })
  );
</script>

<div class="ticket">
  <div class="eyebrow">DEMO TICKET · LAUGH LOFT</div>
  <h3 style="font-size:20px">{ticket.showTitle}</h3>
  <div class="mono" style="color:var(--ink-dim)">{ticket.night} · {ticket.time} · seats {ticket.seats.join(' · ')}</div>
  <div class="qr-shell"><QRCode value={code} label="Demo booking QR ticket" /></div>
  <div class="mono tiny" style="word-break:break-all; max-width:44ch">{ticket.id} · scannable LAUGH-LOOM://v1 ticket</div>
  <div class="honest">Demo booking — no payment processing wired. The QR is generated locally and verifies offline.</div>
  <button class="btn sm" onclick={() => onclose?.()}>Close ticket</button>
</div>
