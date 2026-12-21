<script lang="ts" generics="T extends string">
  interface Props {
    label: string;
    options: { value: T; label: string; aria?: string }[];
    value: T;
  }

  let { label, options, value = $bindable() }: Props = $props();
</script>

<div class="seg" role="radiogroup" aria-label={label}>
  {#each options as option (option.value)}
    <button
      type="button"
      role="radio"
      aria-label={option.aria}
      aria-checked={value === option.value}
      tabindex={value === option.value ? 0 : -1}
      class:on={value === option.value}
      onclick={() => (value = option.value)}
      onkeydown={(e) => {
        const i = options.findIndex((o) => o.value === value);
        const step =
          e.key === 'ArrowRight' || e.key === 'ArrowDown'
            ? 1
            : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
              ? -1
              : 0;
        if (step === 0) return;
        e.preventDefault();
        const next = options[(i + step + options.length) % options.length];
        if (next) {
          value = next.value;
          const group = (e.currentTarget as HTMLElement).parentElement;
          queueMicrotask(() => group?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
        }
      }}
    >
      {option.label}
    </button>
  {/each}
</div>

<style>
  .seg {
    display: inline-flex;
    border: var(--border-strong);
    border-radius: var(--radius-m);
    overflow: hidden;
    background: var(--surface);
  }
  button {
    min-height: 2.25rem;
    padding: 0 var(--space-3);
    font: 600 0.85rem var(--font-sans);
    color: var(--text);
    background: transparent;
    border: 0;
    cursor: pointer;
  }
  button + button {
    border-left: 1px solid var(--border);
  }
  button.on {
    background: var(--inverse-bg);
    color: var(--inverse-text);
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: -3px;
  }
</style>
