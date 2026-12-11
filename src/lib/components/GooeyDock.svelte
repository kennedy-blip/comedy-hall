<script>
  import { onMount } from 'svelte';
  import { hall, openDrawer, closeDrawer, can, setRbac } from '../state/hall.svelte.js';

  let { hidden = false } = $props();

  const items = [
    { id: 'tonight', label: 'Tonight', ico: '🏮' },
    { id: 'bucket', label: 'Bucket', ico: '🪣' },
    { id: 'light', label: 'Light', ico: '🔴' },
    { id: 'studio', label: 'Studio', ico: '🎛' },
    { id: 'lab', label: 'Lab', ico: '🧪' }
  ];

  let buttons = $state({});
  let gooEl = $state(null);
  let blob = $state({ x: 0, w: 0 });
  let resizeTick = $state(0);

  let activeId = $derived(
    hall.light.open ? 'light' : hall.drawer === 'inspector' ? 'inspector' : hall.drawer
  );

  $effect(() => {
    // measure the active pill so the gooey blob can stretch and snap under it
    resizeTick;
    const el = buttons[activeId];
    if (!el || !gooEl) {
      blob = { x: 0, w: 0 };
      return;
    }
    const a = el.getBoundingClientRect();
    const b = gooEl.getBoundingClientRect();
    blob = { x: Math.max(0, a.left - b.left), w: a.width };
  });

  onMount(() => {
    const bump = () => (resizeTick += 1);
    window.addEventListener('resize', bump);
    return () => window.removeEventListener('resize', bump);
  });

  function activate(id) {
    if (id === 'light') {
      hall.light.open = true;
      return;
    }
    if (id === 'inspector') {
      if (!can('inspector')) setRbac('admin');
      openDrawer('inspector');
      return;
    }
    if (hall.drawer === id) closeDrawer();
    else openDrawer(id);
  }
</script>

<div class="dock-wrap" class:idle={hidden} aria-hidden={hidden}>
  <nav class="dock" aria-label="Hall modules">
    <span class="dock-backdrop" aria-hidden="true"></span>
    <span class="dock-goo" bind:this={gooEl} aria-hidden="true">
      <span class="goo-base"></span>
      <span
        class="goo-blob"
        style={`transform:translateX(${blob.x}px); width:${blob.w}px; opacity:${blob.w ? 1 : 0};`}
      ></span>
    </span>

    {#each items as item (item.id)}
      <button
        class="dock-btn"
        class:on={activeId === item.id}
        bind:this={buttons[item.id]}
        onclick={() => activate(item.id)}
        aria-label={item.label}
      >
        <span class="ico">{item.ico}</span>
        <span class="lbl">{item.label}</span>
      </button>
    {/each}
    <button
      class="dock-btn"
      class:on={activeId === 'inspector'}
      bind:this={buttons.inspector}
      onclick={() => activate('inspector')}
      aria-label="Inspector"
    >
      <span class="ico">⌘</span>
      <span class="lbl">Admin</span>
    </button>
  </nav>
</div>
