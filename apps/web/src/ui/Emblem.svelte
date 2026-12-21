<!-- Emblème hexagonal : un rail jaune dans un hexagone aux couleurs de l'encre. -->
<script lang="ts">
  let { size = 32 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
  <polygon class="hex" points="16,2 28,9 28,23 16,30 4,23 4,9" />
  <path class="rail" d="M9 21 L16 11 L23 21" />
</svg>

<style>
  svg {
    display: block;
  }
  .hex {
    fill: var(--ink);
    stroke: var(--ink);
    stroke-width: 2;
    stroke-linejoin: round;
  }
  .rail {
    fill: none;
    stroke: var(--signal-yellow);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
