<script>
  let { venue } = $props();
</script>

<div class="panel">
  <h3>{venue.name}</h3>
  <p class="muted">{venue.blurb}</p>
  <div class="meta-row" style="margin-top:10px">
    <span class="chip"><strong>{venue.capacity}</strong> seats</span>
    <span class="chip"><strong>{venue.agePolicy.split('·')[0].trim()}</strong></span>
    <span class="chip"><strong>2</strong> drink min</span>
    <span class="chip">Step-free</span>
  </div>
  <p class="tiny" style="margin-top:10px">{venue.address}</p>
  <p class="tiny">{venue.accessibility}</p>
  <div class="meta-row" style="margin-top:10px">
    <span class="chip">Members' early window · open</span>
    <span class="chip">Priority seating · free</span>
    <span class="chip">No ads, no paywall</span>
  </div>
</div>
