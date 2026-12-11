<script>
  import QRCode from './QRCode.svelte';
  import { hall, VENUE, activeSet, bitsForSet, sharePack, importPack, currentShow, COMEDIANS, toast, can, setRbac } from '../state/hall.svelte.js';
  import { setListPack, lineupPack, venuePack } from '../share/packs.js';

  let imported = $state('');
  let scanning = $state(false);
  let kind = $state('set');
  let pack = $derived.by(() => {
    if (kind === 'set') return setListPack(activeSet(), bitsForSet(activeSet()));
    if (kind === 'lineup') {
      const show = currentShow();
      return lineupPack(show, show.lineup.map((id) => COMEDIANS.find((c) => c.id === id)).filter(Boolean));
    }
    return venuePack(VENUE);
  });
  let preview = $state(null);
  let lastShare = $derived(hall.packs.lastShare);

  async function mint() {
    if (!can('share')) setRbac('pro');
    const code = await sharePack(pack);
    preview = code;
  }

  async function copy() {
    const code = preview || lastShare?.code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast('Share code copied.', 'ok');
    } catch {
      toast('Clipboard blocked — select the code manually.', 'warn');
    }
  }

  async function doImport() {
    const packIn = await importPack(imported);
    if (packIn) imported = '';
  }

  async function scan() {
    if (!('BarcodeDetector' in window)) {
      toast('No BarcodeDetector in this browser — paste the LAUGH-LOOM code instead.', 'warn');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      toast('Camera open — point at a LAUGH-LOOM QR.', 'info');
      scanning = true;
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.playsInline = true;
      await video.play();
      const loop = async () => {
        if (!scanning) return;
        try {
          const codes = await detector.detect(video);
          if (codes.length) {
            scanning = false;
            for (const t of stream.getTracks()) t.stop();
            imported = codes[0].rawValue;
            await doImport();
            return;
          }
        } catch {}
        setTimeout(loop, 400);
      };
      loop();
    } catch {
      scanning = false;
      toast('Camera RESTRICTED — paste the code instead.', 'warn');
    }
  }

  function shareUrl() {
    return (preview || lastShare?.code || '').slice(0, 60) + '…';
  }
</script>

<div class="col">
  <div class="row" style="justify-content:space-between">
    <div class="row">
      <button class="btn sm" class:primary={kind === 'set'} onclick={() => (kind = 'set')}>Set list</button>
      <button class="btn sm" class:primary={kind === 'lineup'} onclick={() => (kind = 'lineup')}>Lineup sheet</button>
      <button class="btn sm" class:primary={kind === 'venue'} onclick={() => (kind = 'venue')}>Venue pack</button>
    </div>
    <span class="badge idle">LAUGH-LOOM://v1:</span>
  </div>

  <div class="share-grid">
    <div class="panel col">
      <h3>{kind === 'set' ? pack.name : kind === 'lineup' ? pack.show : pack.name}</h3>
      <p class="muted" style="font-size:11.5px">
        {kind === 'set'
          ? `${pack.bits.length} bits · base64url JSON · resolves offline`
          : kind === 'lineup'
            ? `${pack.lineup.length} comics · ${pack.time} · ${pack.venue}`
            : `${pack.capacity} seats · ${pack.rows.length} rows · geometry included`}
      </p>
      <button class="btn primary" onclick={mint}>Mint share code + QR</button>
      {#if preview || lastShare?.code}
        <div class="qr-shell"><QRCode value={preview || lastShare.code} label="Share pack QR" /></div>
        <div class="row">
          <button class="btn sm" onclick={copy}>Copy code</button>
          <span class="mono tiny" style="word-break:break-all">{shareUrl()}</span>
        </div>
      {/if}
    </div>

    <div class="panel col">
      <h3>Import a pack</h3>
      <textarea class="textarea" style="min-height:96px" bind:value={imported} placeholder="Paste LAUGH-LOOM://v1:… here"></textarea>
      <div class="row">
        <button class="btn" onclick={doImport} disabled={!imported.trim()}>Import</button>
        <button class="btn" onclick={scan}>📷 Scan QR</button>
      </div>
      {#if hall.packs.lastImport}
        <div class="honest">
          Imported {hall.packs.lastImport.kind} pack · {hall.packs.lastImport.name || hall.packs.lastImport.show}. Round-trip verified locally.
        </div>
      {/if}
      <div class="tiny">Camera scanning is optional — manual paste always works, no network required.</div>
    </div>
  </div>
</div>

<style>
  .share-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
</style>
