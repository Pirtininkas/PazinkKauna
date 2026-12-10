<script>
  import { submitFeedback } from '../stores/appStore.js';
  import { Info, ShieldCheck, Accessibility, MessageSquarePlus, Star } from 'lucide-svelte';

  let ageGroup = '18–25';
  let rating = 5;
  let suggestion = '';

  const ageOptions = ['<18', '18–25', '26–40', '41–60', '60+'];

  function handleSubmit(e) {
    e.preventDefault();
    if (!suggestion.trim()) return;
    submitFeedback(ageGroup, rating, suggestion);
    suggestion = '';
    rating = 5;
  }
</script>

<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
  <div class="lg:col-span-6 space-y-4">
    <section
      class="rounded-3xl border border-emerald-900/10 bg-white p-6 shadow-sm dark:border-emerald-500/20 dark:bg-[#131F19]"
    >
      <div class="flex items-center gap-2.5">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/80 dark:text-[#4ADE80]"
        >
          <Info class="h-5 w-5" />
        </div>
        <h1 class="text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
          Kaip žaisti „Kauno Tyrinėtoją“?
        </h1>
      </div>

      <ol class="mt-4 space-y-3 text-sm text-slate-700 dark:text-gray-300">
        <li class="flex gap-3">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-bold text-[#15803D] dark:bg-emerald-950 dark:text-[#4ADE80]">1</span>
          <span>Žemėlapyje matote apytiksles ~700 m paieškos zonas Kauno rajonuose. Spustelėkite ant zonos ir perskaitykite užuominą.</span>
        </li>
        <li class="flex gap-3">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-bold text-[#15803D] dark:bg-emerald-950 dark:text-[#4ADE80]">2</span>
          <span>Artėjant prie objekto (nuo 800 m), zonos spalva keičiasi iš žalios į gintarinę ir raudoną. Pasiekus <strong>200 m spindulį</strong>, zona tampa ryškiai raudona.</span>
        </li>
        <li class="flex gap-3">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-bold text-[#15803D] dark:bg-emerald-950 dark:text-[#4ADE80]">3</span>
          <span>Būdami 200 m zonoje nufotografuokite objektą. Sistema užšifruos jūsų GPS koordinates, patikrins atstumą ir skirs 10, 25 arba 50 taškų.</span>
        </li>
      </ol>
    </section>

    <section
      class="rounded-3xl border border-emerald-900/10 bg-white p-6 shadow-sm dark:border-emerald-500/20 dark:bg-[#131F19]"
    >
      <div class="flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-[#F3F4F6]">
        <ShieldCheck class="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />
        <span>Privatumas ir duomenų apsauga</span>
      </div>
      <p class="mt-2 text-xs leading-relaxed text-slate-600 dark:text-gray-300">
        Jūsų tikslios GPS koordinatės atnaujinamos kas 5 sekundes tik jūsų įrenginyje ir iškart užšifruojamos naudojant <strong>Web Crypto API (AES-256-GCM + SHA-256)</strong>. Trečiosios šalys nemato jūsų buvimo vietos istorijos.
      </p>

      <div class="mt-4 flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-[#F3F4F6]">
        <Accessibility class="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />
        <span>Prieinamumas (WCAG AA)</span>
      </div>
      <p class="mt-2 text-xs leading-relaxed text-slate-600 dark:text-gray-300">
        Sąsaja pritaikyta tiek mobiliųjų telefonų ekranams, tiek skaitytuvams: naudojami aukšto kontrasto spalvų deriniai šviesioje ir tamsioje temoje, aiškūs tekstiniai pranešimai šalia spalvinių signalų.
      </p>
    </section>
  </div>

  <div class="lg:col-span-6">
    <section
      class="rounded-3xl border border-emerald-900/10 bg-white p-6 shadow-sm dark:border-emerald-500/20 dark:bg-[#131F19]"
    >
      <div class="flex items-center gap-2.5">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/80 dark:text-[#4ADE80]"
        >
          <MessageSquarePlus class="h-5 w-5" />
        </div>
        <div>
          <h2 class="text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
            Testuotojo atsiliepimų anketa
          </h2>
          <p class="text-xs text-slate-500 dark:text-gray-400">
            Visi atsakymai išsaugomi tiesiogiai Admin skydelyje
          </p>
        </div>
      </div>

      <form on:submit={handleSubmit} class="mt-5 space-y-5">
        <div>
          <span class="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-2">
            Testuotojo amžiaus grupė
          </span>
          <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {#each ageOptions as group}
              <button
                type="button"
                on:click={() => (ageGroup = group)}
                class="rounded-xl border px-3 py-2 text-xs font-semibold transition
                {ageGroup === group
                  ? 'border-[#15803D] bg-[#ECFDF5] text-[#15803D] dark:border-[#4ADE80] dark:bg-emerald-950/80 dark:text-[#4ADE80]'
                  : 'border-emerald-900/10 bg-[#F7FAF8] text-slate-600 hover:bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-[#0C1410] dark:text-gray-300'}"
              >
                {group}
              </button>
            {/each}
          </div>
        </div>

        <div>
          <span class="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-2">
            Naudojimo patogumo įvertinimas ({rating} / 5)
          </span>
          <div class="flex items-center gap-2">
            {#each [1, 2, 3, 4, 5] as star}
              <button
                type="button"
                on:click={() => (rating = star)}
                aria-label="Įvertinti {star} iš 5"
                class="rounded-xl p-2 transition hover:bg-[#ECFDF5] dark:hover:bg-emerald-950/60"
              >
                <Star
                  class="h-6 w-6 transition
                  {star <= rating
                    ? 'fill-[#15803D] text-[#15803D] dark:fill-[#4ADE80] dark:text-[#4ADE80]'
                    : 'text-slate-300 dark:text-gray-600'}"
                />
              </button>
            {/each}
          </div>
        </div>

        <div>
          <label for="fb-suggestion" class="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-2">
            Konkretūs pasiūlymai tobulinimui
          </label>
          <textarea
            id="fb-suggestion"
            rows="4"
            required
            bind:value={suggestion}
            placeholder="Kas veikė puikiai, o ką norėtumėte patobulinti žemėlapyje, užuominose ar dizaine?"
            class="w-full rounded-2xl border border-emerald-900/15 bg-[#F7FAF8] p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none dark:border-emerald-500/20 dark:bg-[#0C1410] dark:text-gray-100 dark:placeholder:text-gray-500"
          ></textarea>
        </div>

        <button
          type="submit"
          class="w-full rounded-2xl bg-[#15803D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0C1410] dark:hover:bg-[#4ADE80]"
        >
          Pateikti atsiliepimą
        </button>
      </form>
    </section>
  </div>
</div>
