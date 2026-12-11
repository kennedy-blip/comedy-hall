<script>
  let { onclose } = $props();
  const keys = [
    ['L', 'Run the light (full-screen timer)'],
    ['space', 'Start / pause THE LIGHT'],
    ['N', 'Advance performer'],
    ['R', 'Reset the light'],
    ['B', 'Open THE BUCKET'],
    ['← / →', 'Switch night'],
    ['/', 'Search the hall'],
    ['?', 'This overlay'],
    ['Esc', 'Close drawer / light']
  ];
  const pad = [
    ['A', 'Light start / pause'],
    ['B', 'Advance performer'],
    ['D-pad', 'Seat-map navigation'],
    ['X', 'Book selected seats']
  ];
</script>

<div class="drawer-layer" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="drawer" style="max-width:640px; height:auto" role="dialog" aria-label="Keyboard shortcuts">
    <div class="drawer-head">
      <h2>Shortcuts & gamepad</h2>
      <div class="chrome-spacer"></div>
      <button class="close-x" onclick={onclose}>✕</button>
    </div>
    <div class="drawer-body grid-2">
      <div class="panel">
        <h3>Keyboard</h3>
        <div class="col" style="gap:6px">
          {#each keys as [k, label] (k)}
            <div class="row" style="justify-content:space-between; font-size:12px">
              <span>{label}</span><span class="kbd">{k}</span>
            </div>
          {/each}
        </div>
      </div>
      <div class="panel">
        <h3>Gamepad (W3C)</h3>
        <div class="col" style="gap:6px">
          {#each pad as [k, label] (k)}
            <div class="row" style="justify-content:space-between; font-size:12px">
              <span>{label}</span><span class="kbd">{k}</span>
            </div>
          {/each}
        </div>
        <div class="divider"></div>
        <div class="tiny">Connect a controller and press any button. The hall shows GAMEPAD ACTIVE in the gatekeeper.</div>
      </div>
    </div>
  </div>
</div>
