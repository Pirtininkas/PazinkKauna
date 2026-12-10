<script>
  export let variant = 'coffee';
</script>

{#if variant === 'coffee'}
  <svg viewBox="0 0 48 48" class="h-10 w-10" fill="none">
    <rect width="48" height="48" rx="3" class="fill-[#EAE8E1] dark:fill-[#222623]" />
    <path
      d="M14 21h16v9a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7v-9Z"
      class="stroke-[#14532D] dark:stroke-[#4ADE80]"
      stroke-width="2.2"
      stroke-linejoin="round"
    />
    <path
      d="M30 23h3a3 3 0 0 1 0 6h-3M19 14c0-2 2-2 2-4M24 14c0-2 2-2 2-4"
      class="stroke-[#14532D] dark:stroke-[#4ADE80]"
      stroke-width="2.2"
      stroke-linecap="round"
    />
  </svg>
{:else if variant === 'bike'}
  <svg viewBox="0 0 48 48" class="h-10 w-10" fill="none">
    <rect width="48" height="48" rx="3" class="fill-[#EAE8E1] dark:fill-[#222623]" />
    <circle cx="15" cy="30" r="5.5" class="stroke-[#14532D] dark:stroke-[#4ADE80]" stroke-width="2.2" />
    <circle cx="33" cy="30" r="5.5" class="stroke-[#14532D] dark:stroke-[#4ADE80]" stroke-width="2.2" />
    <path
      d="M15 30l7-11h7l4 11M22 19l-3-3h-2M29 19l2-3h3"
      class="stroke-[#14532D] dark:stroke-[#4ADE80]"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
{:else if variant === 'art'}
  <svg viewBox="0 0 48 48" class="h-10 w-10" fill="none">
    <rect width="48" height="48" rx="3" class="fill-[#EAE8E1] dark:fill-[#222623]" />
    <path
      d="M24 11c-7.2 0-13 5.2-13 11.7 0 3.7 2.2 6.3 5.4 6.3h2.3c1.3 0 2.3 1 2.3 2.3 0 2.8 1.5 5.7 4.7 5.7 6.3 0 11.3-5.8 11.3-13C37 16.4 31.2 11 24 11Z"
      class="stroke-[#14532D] dark:stroke-[#4ADE80]"
      stroke-width="2.2"
    />
    <circle cx="18" cy="21" r="1.6" class="fill-[#14532D] dark:fill-[#4ADE80]" />
    <circle cx="24" cy="17.5" r="1.6" class="fill-[#14532D] dark:fill-[#4ADE80]" />
    <circle cx="29.5" cy="21.5" r="1.6" class="fill-[#14532D] dark:fill-[#4ADE80]" />
  </svg>
{:else}
  <svg viewBox="0 0 48 48" class="h-10 w-10" fill="none">
    <rect width="48" height="48" rx="3" class="fill-[#EAE8E1] dark:fill-[#222623]" />
    <path
      d="M12 26c0-6 5.4-11 12-11s12 5 12 11v5a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3v-5Z"
      class="stroke-[#14532D] dark:stroke-[#4ADE80]"
      stroke-width="2.2"
    />
    <path
      d="M19 16l2 5M24 15v6M29 16l-2 5"
      class="stroke-[#14532D] dark:stroke-[#4ADE80]"
      stroke-width="2.2"
      stroke-linecap="round"
    />
  </svg>
{/if}
