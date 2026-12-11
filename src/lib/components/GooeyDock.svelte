<script>
  import { hall, openDrawer, closeDrawer, can, setRbac, toast } from '../state/hall.svelte.js';

  const items = [
    { id: 'tonight', label: 'Tonight', ico: '🏮' },
    { id: 'bucket', label: 'Bucket', ico: '🪣' },
    { id: 'light', label: 'Light', ico: '🔴' },
    { id: 'studio', label: 'Studio', ico: '🎛' },
    { id: 'lab', label: 'Lab', ico: '🧪' }
  ];

  function activate(id) {
    if (id === 'light') {
      hall.light.open = true;
      return;
    }
    if (hall.drawer === id) closeDrawer();
    else openDrawer(id);
  }
</script>

<div class="dock-wrap">
  <nav class="dock" aria-label="Hall modules">
    {#each items as item (item.id)}
      <button
        class="dock-btn"
        class:on={hall.drawer === item.id || (item.id === 'light' && hall.light.open)}
        onclick={() => activate(item.id)}
        aria-label={item.label}
      >
        <span class="ico">{item.ico}</span>
        <span class="lbl">{item.label}</span>
      </button>
    {/each}
    <button class="dock-btn" class:on={hall.drawer === 'inspector'} onclick={() => { if (!can('inspector')) setRbac('admin'); openDrawer('inspector'); }} aria-label="Inspector">
      <span class="ico">⌘</span>
      <span class="lbl">Admin</span>
    </button>
  </nav>
</div>
