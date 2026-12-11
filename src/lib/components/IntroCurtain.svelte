<script>
  let { onskip } = $props();
  let hidden = $state(false);
  function skip() {
    hidden = true;
    onskip?.();
  }
</script>

{#if !hidden}
  <div class="curtain" role="presentation" onclick={skip}>
    <div class="curtain-half left"></div>
    <div class="curtain-half right"></div>
    <div class="curtain-logo">
      <div class="loom">LAUGH-LOOM</div>
      <div class="sub">comedy hall · build 59 · tap to skip</div>
    </div>
    <button class="skip" onclick={skip} aria-label="Skip intro">Skip</button>
  </div>
{/if}

<style>
  .skip {
    position: absolute;
    right: 18px;
    bottom: 18px;
    z-index: 4;
    font-family: var(--font-mono);
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #b9b4c6;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    padding: 7px 14px;
    background: rgba(255, 255, 255, 0.04);
  }
</style>
