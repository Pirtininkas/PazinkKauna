<script>
  import { appState, toggleTheme, userStats } from '../stores/appStore.js';
  import { Map, Trophy, Gift, Sun, Moon } from 'lucide-svelte';

  export let activeTab = 'map';

  const navItems = [
    { id: 'map', label: 'Žemėlapis', icon: Map },
    { id: 'leaderboard', label: 'Lyderiai', icon: Trophy },
    { id: 'prizes', label: 'Prizai', icon: Gift },
  ];
</script>

<header
  class="sticky top-0 z-40 border-b border-stone-400 bg-[#F5F4F0]/95 backdrop-blur-sm dark:border-stone-700 dark:bg-[#111312]/95"
>
  <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
    <button
      type="button"
      on:click={() => (activeTab = 'map')}
      class="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded-sm"
    >
      <div
        class="flex h-9 w-9 items-center justify-center rounded-sm border border-[#14532D] bg-[#14532D] font-display text-sm font-bold tracking-tight text-white dark:border-[#4ADE80] dark:bg-[#22C55E] dark:text-[#052E16]"
      >
        KT
      </div>
      <div>
        <span class="block font-display text-base font-bold tracking-tight text-[#141413] dark:text-white">
          Kauno Tyrinėtojas
        </span>
        <span class="block font-mono text-[11px] font-semibold text-[#14532D] dark:text-[#4ADE80]">
          {$userStats.totalPoints} TŠK · {$userStats.completedCount}/{$appState.locations.length} VIETŲ
        </span>
      </div>
    </button>

    <nav aria-label="Pagrindinė navigacija" class="hidden md:flex items-center gap-1">
      {#each navItems as item}
        <button
          type="button"
          on:click={() => (activeTab = item.id)}
          class="flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition
          {activeTab === item.id
            ? 'border-[#141413] bg-[#141413] text-white dark:border-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#111312]'
            : 'border-transparent text-[#292524] hover:border-stone-400 hover:bg-[#EAE8E1] dark:text-stone-200 dark:hover:border-stone-600 dark:hover:bg-[#1C1F1D]'}"
        >
          <svelte:component this={item.icon} class="h-3.5 w-3.5" />
          <span>{item.label}</span>
        </button>
      {/each}
    </nav>

    <button
      type="button"
      on:click={toggleTheme}
      aria-label={$appState.theme === 'light' ? 'Įjungti tamsiąją temą' : 'Įjungti šviesiąją temą'}
      class="flex h-9 items-center gap-2 rounded-sm border border-stone-400 bg-white px-3 text-xs font-bold uppercase tracking-wider text-[#141413] transition hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#191C1A] dark:text-white dark:hover:bg-[#222623]"
    >
      {#if $appState.theme === 'light'}
        <Moon class="h-3.5 w-3.5" />
        <span class="hidden sm:inline">Tamsi</span>
      {:else}
        <Sun class="h-3.5 w-3.5 text-[#4ADE80]" />
        <span class="hidden sm:inline">Šviesi</span>
      {/if}
    </button>
  </div>
</header>

<nav
  aria-label="Mobilioji navigacija"
  class="fixed bottom-0 left-0 right-0 z-40 border-t border-stone-400 bg-[#F5F4F0]/95 backdrop-blur-sm md:hidden dark:border-stone-700 dark:bg-[#111312]/95"
>
  <div class="grid grid-cols-3 px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
    {#each navItems as item}
      <button
        type="button"
        on:click={() => (activeTab = item.id)}
        class="flex flex-col items-center justify-center gap-1 rounded-sm py-1.5 text-[11px] font-bold uppercase tracking-wider transition
        {activeTab === item.id
          ? 'bg-[#141413] text-white dark:bg-[#F2F2EE] dark:text-[#111312]'
          : 'text-[#292524] hover:bg-[#EAE8E1] dark:text-stone-300 dark:hover:bg-[#1C1F1D]'}"
      >
        <svelte:component this={item.icon} class="h-4 w-4" />
        <span>{item.label}</span>
      </button>
    {/each}
  </div>
</nav>
