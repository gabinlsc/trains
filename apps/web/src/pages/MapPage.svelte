<script lang="ts">
  import { onDestroy } from 'svelte';
  import GameScreen from '../game/GameScreen.svelte';
  import { GameSession } from '../game/session.svelte.ts';

  const session = new GameSession();
  onDestroy(() => {
    session.dispose();
  });
</script>

<GameScreen {session} />
