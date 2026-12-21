<script lang="ts">
  import { barLayout } from './charts.ts';

  interface Props {
    label: string;
    bars: { label: string; value: number; color?: string }[];
    format: (v: number) => string;
  }

  let { label, bars, format }: Props = $props();
  const W = 300;
  const H = 120;
  const layout = $derived(
    barLayout(
      bars.map((b) => b.value),
      W,
      H,
      8,
    ),
  );
</script>

<figure>
  <svg viewBox="0 0 {W} {H + 18}" role="img" aria-label={label}>
    {#each layout as r, i (i)}
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={bars[i]?.color ?? 'var(--rail)'} />
      <text x={r.x + r.w / 2} y={H + 13} text-anchor="middle">{bars[i]?.label}</text>
    {/each}
  </svg>
  <table class="sr">
    <caption>{label}</caption>
    <tbody>
      {#each bars as b (b.label)}
        <tr><th scope="row">{b.label}</th><td>{format(b.value)}</td></tr>
      {/each}
    </tbody>
  </table>
</figure>

<style>
  figure {
    margin: 0;
  }
  svg {
    width: 100%;
    height: auto;
  }
  text {
    fill: var(--text);
    font: 0.65rem var(--font-sans);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
