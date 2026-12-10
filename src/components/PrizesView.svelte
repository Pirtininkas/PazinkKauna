<script>
  import { appState } from '../stores/appStore.js';
  import SponsorLogo from './SponsorLogo.svelte';
</script>

<div class="space-y-5">
  <div class="border-b border-stone-400 pb-3 dark:border-stone-700">
    <h1 class="font-display text-xl font-bold text-[#141413] dark:text-white">
      Mėnesio prizai
    </h1>
  </div>

  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    {#each $appState.sponsors as sponsor (sponsor.id)}
      <article
        class="flex flex-col justify-between rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A]"
      >
        <div>
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <SponsorLogo variant={sponsor.logoVariant} />
              <div>
                <h2 class="font-display text-base font-bold text-[#141413] dark:text-white">
                  {sponsor.name}
                </h2>
                <p class="text-xs font-semibold text-[#44403C] dark:text-stone-300">{sponsor.category}</p>
              </div>
            </div>

            <span
              class="shrink-0 rounded-sm border px-2.5 py-1 font-mono text-xs font-bold uppercase
              {sponsor.tier === '1 vieta'
                ? 'border-[#B45309] bg-[#FEF3C7] text-[#78350F] dark:border-amber-400 dark:bg-amber-950 dark:text-amber-200'
                : sponsor.tier === '2 vieta'
                  ? 'border-stone-500 bg-[#EAE8E1] text-[#141413] dark:border-stone-500 dark:bg-[#222623] dark:text-white'
                  : sponsor.tier === '3 vieta'
                    ? 'border-[#9A3412] bg-[#FFEDD5] text-[#7C2D12] dark:border-orange-400 dark:bg-orange-950 dark:text-orange-200'
                    : 'border-[#14532D] bg-[#E6EFE9] text-[#14532D] dark:border-[#4ADE80] dark:bg-[#17281E] dark:text-[#4ADE80]'}"
            >
              {sponsor.tier}
            </span>
          </div>

          <div
            class="mt-4 rounded-sm border border-stone-300 bg-[#F5F4F0] p-4 dark:border-stone-700 dark:bg-[#111312]"
          >
            <p class="text-xs font-bold uppercase tracking-wider text-[#14532D] dark:text-[#4ADE80]">
              {sponsor.prizeTitle}
            </p>
            <p class="mt-1.5 text-sm font-medium leading-relaxed text-[#292524] dark:text-stone-200">
              {sponsor.description}
            </p>
          </div>
        </div>
      </article>
    {/each}
  </div>
</div>
