<script>
  import { comedianById } from '../data/demoHall.js';
  import { hall } from '../state/hall.svelte.js';

  let { lineup = [], onselect } = $props();
</script>

<div class="lineup">
  {#each lineup as id (id)}
    {@const comic = comedianById(id)}
    {#if comic}
      <button class="comic" onclick={() => onselect?.(comic.id)}>
        <div class="row" style="justify-content:space-between; align-items:flex-start">
          <span class="avatar">{comic.name.split(' ').map((p) => p[0]).join('')}</span>
          {#if hall.follows.includes(comic.id)}<span class="badge ok" style="height:18px; font-size:8px">FOLLOWING</span>{/if}
        </div>
        <strong>{comic.name}</strong>
        <span class="role">{comic.role} · {comic.style.slice(0, 2).join(' / ')}</span>
        <span class="styles">
          {#each comic.style.slice(0, 2) as tag (tag)}<span class="tag">{tag}</span>{/each}
        </span>
      </button>
    {/if}
  {/each}
</div>
