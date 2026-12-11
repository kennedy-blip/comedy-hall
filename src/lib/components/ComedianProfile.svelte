<script>
  import GlassDrawer from './GlassDrawer.svelte';
  import { hall, toggleFollow, toast, scheduleReminder, requestPermission } from '../state/hall.svelte.js';

  let { comic, onclose } = $props();
  let following = $derived(hall.follows.includes(comic.id));

  function follow() {
    toggleFollow(comic.id);
  }
  async function remind() {
    if (hall.permissions.notifications !== 'active') {
      await requestPermission?.('notifications').catch(() => {});
    }
    await scheduleReminder({
      id: `show-${comic.id}-${Date.now()}`,
      atMillis: Date.now() + 45 * 60 * 1000,
      title: `LAUGH LOFT — ${comic.name} tonight`,
      body: 'Doors 7:30, show 8:00. You asked to be reminded.'
    });
  }
</script>

<GlassDrawer title={comic.name} sub={`${comic.pronouns} · ${comic.role} · ${comic.followers} followers`} onclose={onclose}>
  <div class="col">
    <div class="row">
      <span class="avatar-lg">{comic.name.split(' ').map((p) => p[0]).join('')}</span>
      <div class="styles">
        {#each comic.style as tag (tag)}<span class="tag">{tag}</span>{/each}
      </div>
    </div>
    <p class="muted" style="font-size:13px">{comic.bio}</p>
    <div class="divider"></div>
    <div>
      <div class="label">Upcoming shows</div>
      <div class="col" style="gap:6px">
        {#each comic.upcoming as show (show)}
          <div class="row" style="justify-content:space-between; font-size:12px; padding:7px 10px; border-radius:10px; background:var(--glass); border:1px solid var(--glass-brd)">
            <span>{show}</span>
            <span class="mono tiny">demo</span>
          </div>
        {/each}
      </div>
    </div>
    <div class="row">
      <button class="btn primary" onclick={follow}>{following ? 'Following ✔' : 'Follow'}</button>
      <button class="btn" onclick={remind}>Remind me</button>
      <span class="tiny">Follows sync last-writer-wins per field.</span>
    </div>
  </div>
</GlassDrawer>

<style>
  .avatar-lg {
    width: 52px; height: 52px; border-radius: 50%;
    display: grid; place-items: center;
    font-family: var(--font-display); font-size: 22px;
    background: color-mix(in srgb, var(--accent) 26%, transparent);
    border: 1px solid var(--glass-brd);
  }
  .styles { display: flex; flex-wrap: wrap; gap: 5px; }
</style>
