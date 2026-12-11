<script>
  import { qrPathApi } from '../qr/path.js';
  let { value = '', size = 220, label = 'QR code' } = $props();
  let matrix = $derived(qrPathApi(value));
</script>

<svg
  viewBox={`0 0 ${matrix.size + 2} ${matrix.size + 2}`}
  role="img"
  aria-label={label}
  shape-rendering="crispEdges"
>
  <rect width="100%" height="100%" fill="#ffffff" />
  <g transform="translate(1,1)">
    <path d={matrix.path} fill="#0b0b10" />
  </g>
</svg>

<style>
  svg { width: 100%; height: auto; display: block; }
</style>
