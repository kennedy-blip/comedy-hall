<script>
  let { children } = $props();
</script>

<div class="phone-shell">
  <div class="phone">
    <div class="phone-notch"></div>
    <div class="phone-screen">
      {@render children()}
    </div>
    <div class="phone-home"><i></i></div>
  </div>
</div>

<style>
  .phone-screen {
    transform: translateZ(0);
    position: relative;
  }
  .phone-home {
    position: absolute;
    bottom: 14px;
    left: 0;
    right: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
    z-index: 6;
  }
  .phone-home i {
    width: 100px;
    height: 4px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.35);
    display: block;
  }
  .phone-shell { z-index: 3; }
</style>
