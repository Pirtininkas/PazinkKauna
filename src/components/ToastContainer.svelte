<script>
  import { toasts, removeToast } from '../stores/appStore.js';
  import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-svelte';
  import { fly } from 'svelte/transition';
</script>

<div
  aria-live="polite"
  class="pointer-events-none fixed top-16 right-3 left-3 sm:left-auto sm:right-5 z-[9999] flex flex-col gap-2 sm:w-96"
>
  {#each $toasts as toast (toast.id)}
    <div
      transition:fly={{ y: -12, duration: 180 }}
      class="pointer-events-auto flex items-start gap-3 rounded-sm border-2 bg-white p-3.5 text-[#141413] dark:bg-[#191C1A] dark:text-[#F2F2EE]
      {toast.type === 'success'
        ? 'border-[#14532D] dark:border-[#4ADE80]'
        : toast.type === 'error'
          ? 'border-[#B91C1C] dark:border-red-400'
          : toast.type === 'warning'
            ? 'border-[#B45309] dark:border-amber-400'
            : 'border-stone-500 dark:border-stone-500'}"
    >
      <div class="mt-0.5 shrink-0">
        {#if toast.type === 'success'}
          <CheckCircle2 class="h-4 w-4 text-[#14532D] dark:text-[#4ADE80]" />
        {:else if toast.type === 'error'}
          <XCircle class="h-4 w-4 text-[#B91C1C] dark:text-red-400" />
        {:else if toast.type === 'warning'}
          <AlertTriangle class="h-4 w-4 text-[#B45309] dark:text-amber-400" />
        {:else}
          <Info class="h-4 w-4 text-[#141413] dark:text-stone-200" />
        {/if}
      </div>

      <div class="min-w-0 flex-1">
        <p class="text-sm font-bold leading-snug">{toast.title}</p>
        {#if toast.message}
          <p class="mt-0.5 text-xs font-medium text-[#44403C] dark:text-stone-300">{toast.message}</p>
        {/if}
      </div>

      <button
        type="button"
        on:click={() => removeToast(toast.id)}
        aria-label="Uždaryti pranešimą"
        class="rounded-sm p-1 text-[#44403C] hover:bg-[#EAE8E1] dark:text-stone-300 dark:hover:bg-[#222623]"
      >
        <X class="h-4 w-4" />
      </button>
    </div>
  {/each}
</div>
