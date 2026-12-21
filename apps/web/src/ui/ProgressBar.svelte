<script lang="ts">
  interface Props {
    value: number;
    label: string;
    color?: string;
  }

  let { value, label, color = 'var(--rail)' }: Props = $props();
  const clamped = $derived(Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0)));
</script>

<div
  class="bar"
  role="progressbar"
  aria-label={label}
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={Math.round(clamped * 100)}
>
  <div class="fill" style:width="{clamped * 100}%" style:background={color}></div>
</div>

<style>
  .bar {
    height: 0.6rem;
    background: var(--land);
    border: 1px solid var(--text);
    border-radius: 999px;
    overflow: hidden;
  }
  .fill {
    height: 100%;
  }
</style>
