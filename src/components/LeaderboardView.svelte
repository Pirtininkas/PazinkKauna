<script>
  import {
    appState,
    leaderboardTop10,
    setNickname,
    simulateMonthEndReset,
    exportStateBackupJson,
  } from '../stores/appStore.js';
  import { formatPoints, formatPlaces, getDaysUntilMonthEnd, formatLtDateTime } from '../utils/lt.js';
  import { Clock, UserCheck, RotateCcw, Download, Award } from 'lucide-svelte';

  let nicknameInput = $appState.nickname;
  $: daysLeft = getDaysUntilMonthEnd();

  function handleNicknameSave(e) {
    e.preventDefault();
    if (setNickname(nicknameInput)) {
      nicknameInput = $appState.nickname;
    }
  }
</script>

<div class="space-y-6">
  <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
    <div
      class="lg:col-span-7 rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A]"
    >
      <div class="flex items-baseline justify-between border-b border-stone-300 pb-3 dark:border-stone-700">
        <h1 class="font-display text-xl font-bold text-[#141413] dark:text-white">
          Lyderių lentelė
        </h1>
        <span class="font-mono text-xs font-bold uppercase text-[#14532D] dark:text-[#4ADE80]">
          TOP 10
        </span>
      </div>

      <form on:submit={handleNicknameSave} class="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div class="relative flex-1">
          <UserCheck class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#44403C] dark:text-stone-300" />
          <input
            type="text"
            bind:value={nicknameInput}
            maxlength="24"
            placeholder="Jūsų slapyvardis"
            class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] py-2 pl-9 pr-3 text-sm font-semibold text-[#141413] placeholder:text-stone-500 focus:border-[#14532D] focus:outline-none dark:border-stone-600 dark:bg-[#111312] dark:text-white dark:placeholder:text-stone-400"
          />
        </div>
        <button
          type="submit"
          class="rounded-sm border border-[#141413] bg-[#141413] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#292524] dark:border-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#111312]"
        >
          Išsaugoti
        </button>
      </form>
    </div>

    <div
      class="lg:col-span-5 flex flex-col justify-between rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A]"
    >
      <div class="flex items-center justify-between border-b border-stone-300 pb-3 dark:border-stone-700">
        <span class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#44403C] dark:text-stone-300">
          <Clock class="h-3.5 w-3.5" />
          Mėnesio ciklas
        </span>
        <span class="font-mono text-base font-bold text-[#141413] dark:text-white">
          {daysLeft} d.
        </span>
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          on:click={simulateMonthEndReset}
          class="inline-flex items-center gap-1.5 rounded-sm border border-[#14532D] bg-[#14532D] px-3 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#166534] dark:border-[#4ADE80] dark:bg-[#22C55E] dark:text-[#052E16]"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          Užbaigti mėnesį
        </button>

        <button
          type="button"
          on:click={exportStateBackupJson}
          class="inline-flex items-center gap-1.5 rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#141413] transition hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
        >
          <Download class="h-3.5 w-3.5" />
          JSON kopija
        </button>
      </div>
    </div>
  </div>

  {#if $appState.lastMonthWinners}
    <div
      class="rounded-sm border-2 border-[#14532D] bg-white p-5 dark:border-[#4ADE80] dark:bg-[#191C1A]"
    >
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#14532D] dark:text-[#4ADE80]">
          <Award class="h-4 w-4" />
          <span>Nugalėtojai · {$appState.lastMonthWinners.monthLabel}</span>
        </div>
        <span class="font-mono text-xs text-[#44403C] dark:text-stone-300">
          {formatLtDateTime($appState.lastMonthWinners.simulatedAt)}
        </span>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {#each $appState.lastMonthWinners.winners as winner, idx}
          <div class="rounded-sm border border-stone-300 bg-[#F5F4F0] px-4 py-3 text-sm dark:border-stone-700 dark:bg-[#111312]">
            <span class="font-mono text-xs font-bold text-[#14532D] dark:text-[#4ADE80]">0{idx + 1} VIETA</span>
            <p class="mt-0.5 font-bold text-[#141413] dark:text-white">{winner.nickname}</p>
            <p class="font-mono text-xs font-semibold text-[#44403C] dark:text-stone-300">{formatPoints(winner.points)}</p>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <div
    class="overflow-hidden rounded-sm border border-stone-400 bg-white dark:border-stone-700 dark:bg-[#191C1A]"
  >
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead
          class="border-b border-stone-400 bg-[#EAE8E1] font-mono text-xs font-bold uppercase tracking-wider text-[#292524] dark:border-stone-700 dark:bg-[#111312] dark:text-stone-200"
        >
          <tr>
            <th class="px-4 py-3 w-16">#</th>
            <th class="px-4 py-3">Žaidėjas</th>
            <th class="px-4 py-3 text-center">Vietos</th>
            <th class="px-4 py-3 text-right">Taškai</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-stone-300 dark:divide-stone-700">
          {#each $leaderboardTop10 as player, index (player.id)}
            <tr
              class="transition
              {player.isCurrentUser
                ? 'bg-[#E6EFE9] dark:bg-[#17281E]'
                : 'hover:bg-[#F5F4F0] dark:hover:bg-[#222623]'}"
            >
              <td class="px-4 py-3 font-mono font-bold">
                {#if index === 0}
                  <span class="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-[#B45309] text-white">1</span>
                {:else if index === 1}
                  <span class="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-[#44403C] text-white">2</span>
                {:else if index === 2}
                  <span class="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-[#7C2D12] text-white">3</span>
                {:else}
                  <span class="pl-1.5 text-[#44403C] dark:text-stone-300">{index + 1}</span>
                {/if}
              </td>
              <td class="px-4 py-3 font-bold text-[#141413] dark:text-white">
                <div class="flex items-center gap-2">
                  <span>{player.nickname}</span>
                  {#if player.isCurrentUser}
                    <span
                      class="rounded-sm bg-[#14532D] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-[#22C55E] dark:text-[#052E16]"
                    >
                      JŪS
                    </span>
                  {/if}
                </div>
              </td>
              <td class="px-4 py-3 text-center font-mono text-xs font-semibold text-[#292524] dark:text-stone-200">
                {formatPlaces(player.completedCount)}
              </td>
              <td class="px-4 py-3 text-right font-mono font-bold text-[#14532D] dark:text-[#4ADE80]">
                {formatPoints(player.points)}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
