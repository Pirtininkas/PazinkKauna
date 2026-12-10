<script>
  import {
    appState,
    addLocation,
    updateLocation,
    deleteLocation,
    addSponsor,
    updateSponsor,
    deleteSponsor,
    exportStateBackupJson,
    resetAllDemoData,
    addToast,
  } from '../stores/appStore.js';
  import { pointsForDifficulty, formatLtDateTime, escapeXml } from '../utils/lt.js';
  import { compressImageFile } from '../utils/geo.js';
  import {
    MapPin,
    Gift,
    MessageSquare,
    Plus,
    Pencil,
    Trash2,
    Download,
    RotateCcw,
    Lock,
    LogOut,
    ArrowLeft,
  } from 'lucide-svelte';

  export let onExit = () => {};

  const ADMIN_PIN = '2026';
  const ADMIN_AUTH_KEY = 'kauno_tyrinetojas_admin_unlocked';

  function readUnlockedState() {
    try {
      return typeof window !== 'undefined' && window.sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  }

  let isUnlocked = readUnlockedState();
  let pinInput = '';

  function handleUnlock(e) {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      isUnlocked = true;
      pinInput = '';
      try {
        window.sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
      } catch {
        // Ignoruojame sessionStorage apribojimus
      }
      addToast('success', 'Admin skydelis atrakintas');
    } else {
      addToast('error', 'Neteisingas PIN kodas');
    }
  }

  function handleLockAdmin() {
    isUnlocked = false;
    try {
      window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Ignoruojame sessionStorage apribojimus
    }
  }

  let adminTab = 'locations';

  let editingLocId = null;
  let locName = '';
  let locDistrict = '';
  let locLat = 54.8985;
  let locLng = 23.9036;
  let locDifficulty = 'Vidutinis';
  let locClue = '';
  let locImage = '';

  let editingSponsorId = null;
  let spName = '';
  let spCategory = '';
  let spTier = '1 vieta';
  let spPrizeTitle = '';
  let spDescription = '';
  let spLogoVariant = 'coffee';

  let feedbackAgeFilter = 'Visi';

  $: filteredFeedbacks =
    feedbackAgeFilter === 'Visi'
      ? $appState.feedbacks
      : $appState.feedbacks.filter((f) => f.ageGroup === feedbackAgeFilter);

  function resetLocationForm() {
    editingLocId = null;
    locName = '';
    locDistrict = '';
    locLat = 54.8985;
    locLng = 23.9036;
    locDifficulty = 'Vidutinis';
    locClue = '';
    locImage = '';
  }

  function startEditLocation(loc) {
    editingLocId = loc.id;
    locName = loc.name;
    locDistrict = loc.district;
    locLat = loc.lat;
    locLng = loc.lng;
    locDifficulty = loc.difficulty;
    locClue = loc.clue;
    locImage = loc.referenceImage;
  }

  async function handleRefImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      locImage = await compressImageFile(file, 640, 0.72);
    } catch (err) {
      addToast('error', 'Nepavyko įkelti nuotraukos', err?.message || '');
    } finally {
      e.target.value = '';
    }
  }

  function handleLocationSubmit(e) {
    e.preventDefault();
    const name = locName.trim();
    const district = locDistrict.trim();
    const clue = locClue.trim();
    const lat = Number(locLat);
    const lng = Number(locLng);

    if (!name || !district || !clue) {
      addToast('error', 'Užpildykite visus privalomus laukus');
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      addToast('error', 'Neteisingos koordinatės');
      return;
    }

    const safeTitle = escapeXml(name);
    const payload = {
      name,
      district,
      lat,
      lng,
      difficulty: locDifficulty,
      points: pointsForDifficulty(locDifficulty),
      clue,
      referenceImage:
        locImage.trim() ||
        'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#14532D"/><text x="320" y="185" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="bold" fill="#fff">${safeTitle}</text></svg>`
          ),
    };

    if (editingLocId) {
      updateLocation({ ...payload, id: editingLocId });
    } else {
      addLocation(payload);
    }
    resetLocationForm();
  }

  function resetSponsorForm() {
    editingSponsorId = null;
    spName = '';
    spCategory = '';
    spTier = '1 vieta';
    spPrizeTitle = '';
    spDescription = '';
    spLogoVariant = 'coffee';
  }

  function startEditSponsor(sp) {
    editingSponsorId = sp.id;
    spName = sp.name;
    spCategory = sp.category;
    spTier = sp.tier;
    spPrizeTitle = sp.prizeTitle;
    spDescription = sp.description;
    spLogoVariant = sp.logoVariant || 'coffee';
  }

  function handleSponsorSubmit(e) {
    e.preventDefault();
    const name = spName.trim();
    const category = spCategory.trim();
    const prizeTitle = spPrizeTitle.trim();
    const description = spDescription.trim();

    if (!name || !category || !prizeTitle || !description) {
      addToast('error', 'Užpildykite visus rėmėjo laukus');
      return;
    }

    const payload = {
      name,
      category,
      tier: spTier,
      prizeTitle,
      description,
      logoVariant: spLogoVariant,
    };

    if (editingSponsorId) {
      updateSponsor({ ...payload, id: editingSponsorId });
    } else {
      addSponsor(payload);
    }
    resetSponsorForm();
  }
</script>

<div class="mb-4 flex items-center justify-between border-b border-stone-400 pb-3 dark:border-stone-700">
  <button
    type="button"
    on:click={onExit}
    class="inline-flex items-center gap-1.5 rounded-sm border border-stone-400 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#141413] hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#191C1A] dark:text-white"
  >
    <ArrowLeft class="h-3.5 w-3.5" />
    Grįžti į žemėlapį
  </button>
  <span class="font-mono text-xs font-bold uppercase text-[#44403C] dark:text-stone-400">/admin</span>
</div>

{#if !isUnlocked}
  <div class="mx-auto max-w-md py-8">
    <div
      class="rounded-sm border border-stone-400 bg-white p-6 dark:border-stone-700 dark:bg-[#191C1A]"
    >
      <div class="flex items-center gap-2 text-[#141413] dark:text-white">
        <Lock class="h-5 w-5" />
        <h1 class="font-display text-lg font-bold">Admin prieiga</h1>
      </div>

      <form on:submit={handleUnlock} class="mt-5 space-y-4">
        <div>
          <label for="admin-pin-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1.5">
            PIN kodas
          </label>
          <input
            id="admin-pin-input"
            type="password"
            inputmode="numeric"
            required
            bind:value={pinInput}
            placeholder="••••"
            class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3.5 py-2.5 font-mono text-sm font-bold tracking-widest text-[#141413] focus:border-[#14532D] focus:outline-none dark:border-stone-600 dark:bg-[#111312] dark:text-white"
          />
        </div>

        <button
          type="submit"
          class="w-full rounded-sm border border-[#141413] bg-[#141413] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#292524] dark:border-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#111312]"
        >
          Atrakinti
        </button>
      </form>
    </div>
  </div>
{:else}
  <div class="space-y-6">
    <div
      class="rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A]"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="font-display text-xl font-bold text-[#141413] dark:text-white">Admin skydelis</h1>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            on:click={exportStateBackupJson}
            class="inline-flex items-center gap-1.5 rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#141413] transition hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
          >
            <Download class="h-3.5 w-3.5" />
            JSON
          </button>

          <button
            type="button"
            on:click={resetAllDemoData}
            class="inline-flex items-center gap-1.5 rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#141413] transition hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            Atstatyti
          </button>

          <button
            type="button"
            on:click={handleLockAdmin}
            class="inline-flex items-center gap-1.5 rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#141413] transition hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
          >
            <LogOut class="h-3.5 w-3.5" />
            Užrakinti
          </button>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          on:click={() => (adminTab = 'locations')}
          class="inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition
          {adminTab === 'locations'
            ? 'border-[#141413] bg-[#141413] text-white dark:border-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#111312]'
            : 'border-stone-400 bg-[#F5F4F0] text-[#141413] hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#111312] dark:text-white'}"
        >
          <MapPin class="h-3.5 w-3.5" />
          Vietos ({$appState.locations.length})
        </button>

        <button
          type="button"
          on:click={() => (adminTab = 'sponsors')}
          class="inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition
          {adminTab === 'sponsors'
            ? 'border-[#141413] bg-[#141413] text-white dark:border-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#111312]'
            : 'border-stone-400 bg-[#F5F4F0] text-[#141413] hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#111312] dark:text-white'}"
        >
          <Gift class="h-3.5 w-3.5" />
          Rėmėjai ({$appState.sponsors.length})
        </button>

        <button
          type="button"
          on:click={() => (adminTab = 'feedback')}
          class="inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition
          {adminTab === 'feedback'
            ? 'border-[#141413] bg-[#141413] text-white dark:border-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#111312]'
            : 'border-stone-400 bg-[#F5F4F0] text-[#141413] hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#111312] dark:text-white'}"
        >
          <MessageSquare class="h-3.5 w-3.5" />
          Atsiliepimai ({$appState.feedbacks.length})
        </button>
      </div>
    </div>

    {#if adminTab === 'locations'}
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          on:submit={handleLocationSubmit}
          class="lg:col-span-5 rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A] space-y-4 h-fit"
        >
          <h2 class="font-display text-base font-bold text-[#141413] dark:text-white">
            {editingLocId ? 'Redaguoti vietą' : 'Pridėti vietą'}
          </h2>

          <div>
            <label for="loc-name-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
              Pavadinimas
            </label>
            <input
              id="loc-name-input"
              type="text"
              required
              bind:value={locName}
              placeholder="pvz., Ramybės parkas"
              class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="loc-district-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
                Rajonas
              </label>
              <input
                id="loc-district-input"
                type="text"
                required
                bind:value={locDistrict}
                placeholder="pvz., Naujamiestis"
                class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
              />
            </div>
            <div>
              <label for="loc-diff-select" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
                Sudėtingumas
              </label>
              <select
                id="loc-diff-select"
                bind:value={locDifficulty}
                class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
              >
                <option value="Lengvas">Lengvas (10 tšk.)</option>
                <option value="Vidutinis">Vidutinis (25 tšk.)</option>
                <option value="Sunkus">Sunkus (50 tšk.)</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="loc-lat-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
                Lat
              </label>
              <input
                id="loc-lat-input"
                type="number"
                step="0.0001"
                required
                bind:value={locLat}
                class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 font-mono text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
              />
            </div>
            <div>
              <label for="loc-lng-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
                Lng
              </label>
              <input
                id="loc-lng-input"
                type="number"
                step="0.0001"
                required
                bind:value={locLng}
                class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 font-mono text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label for="loc-clue-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
              Užuomina
            </label>
            <textarea
              id="loc-clue-input"
              rows="3"
              required
              bind:value={locClue}
              class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] p-3 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
            ></textarea>
          </div>

          <div>
            <label for="loc-image-url" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
              Nuotrauka
            </label>
            <input
              id="loc-image-url"
              type="text"
              bind:value={locImage}
              placeholder="/locations/... arba https://..."
              class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white mb-2"
            />
            <input
              id="loc-image-file"
              aria-label="Įkelti nuotraukos failą"
              type="file"
              accept="image/*"
              on:change={handleRefImageUpload}
              class="text-xs font-semibold text-[#44403C] dark:text-stone-300"
            />
          </div>

          <div class="flex gap-2 pt-2">
            <button
              type="submit"
              class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-[#14532D] bg-[#14532D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534] dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#052E16]"
            >
              <Plus class="h-4 w-4" />
              {editingLocId ? 'Išsaugoti' : 'Pridėti'}
            </button>
            {#if editingLocId}
              <button
                type="button"
                on:click={resetLocationForm}
                class="rounded-sm border border-stone-400 px-4 py-2.5 text-xs font-bold uppercase text-[#141413] dark:border-stone-600 dark:text-white"
              >
                Atšaukti
              </button>
            {/if}
          </div>
        </form>

        <div class="lg:col-span-7 space-y-2.5">
          {#each $appState.locations as loc (loc.id)}
            <div
              class="flex items-start justify-between gap-4 rounded-sm border border-stone-400 bg-white p-4 dark:border-stone-700 dark:bg-[#191C1A]"
            >
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-display font-bold text-sm text-[#141413] dark:text-white">{loc.name}</span>
                  <span class="rounded-sm border border-stone-400 bg-[#F5F4F0] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-stone-200">
                    {loc.district}
                  </span>
                  <span class="font-mono text-xs font-bold text-[#14532D] dark:text-[#4ADE80]">
                    {loc.difficulty} · {loc.points} tšk.
                  </span>
                </div>
                <p class="mt-1 text-xs font-medium text-[#292524] dark:text-stone-300">{loc.clue}</p>
                <p class="mt-1 font-mono text-[11px] font-semibold text-[#44403C] dark:text-stone-400">
                  {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                </p>
              </div>

              <div class="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  on:click={() => startEditLocation(loc)}
                  aria-label="Redaguoti {loc.name}"
                  class="rounded-sm p-2 text-[#44403C] hover:bg-[#EAE8E1] hover:text-[#141413] dark:text-stone-300 dark:hover:bg-[#222623]"
                >
                  <Pencil class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  on:click={() => deleteLocation(loc.id)}
                  aria-label="Ištrinti {loc.name}"
                  class="rounded-sm p-2 text-[#44403C] hover:bg-red-100 hover:text-[#B91C1C] dark:text-stone-300 dark:hover:bg-red-950"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </div>
          {/each}
        </div>
      </div>

    {:else if adminTab === 'sponsors'}
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          on:submit={handleSponsorSubmit}
          class="lg:col-span-5 rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A] space-y-4 h-fit"
        >
          <h2 class="font-display text-base font-bold text-[#141413] dark:text-white">
            {editingSponsorId ? 'Redaguoti rėmėją' : 'Pridėti rėmėją'}
          </h2>

          <div>
            <label for="sp-name-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
              Pavadinimas
            </label>
            <input
              id="sp-name-input"
              type="text"
              required
              bind:value={spName}
              class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="sp-category-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
                Kategorija
              </label>
              <input
                id="sp-category-input"
                type="text"
                required
                bind:value={spCategory}
                class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
              />
            </div>
            <div>
              <label for="sp-tier-select" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
                Lygis
              </label>
              <select
                id="sp-tier-select"
                bind:value={spTier}
                class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
              >
                <option value="1 vieta">1 vieta</option>
                <option value="2 vieta">2 vieta</option>
                <option value="3 vieta">3 vieta</option>
                <option value="Specialusis prizas">Specialusis prizas</option>
              </select>
            </div>
          </div>

          <div>
            <label for="sp-logo-select" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
              Ikona
            </label>
            <select
              id="sp-logo-select"
              bind:value={spLogoVariant}
              class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
            >
              <option value="coffee">Kava / Kavinė</option>
              <option value="bike">Dviračiai</option>
              <option value="art">Menas / Kultūra</option>
              <option value="bakery">Kepyklėlė</option>
            </select>
          </div>

          <div>
            <label for="sp-prize-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
              Prizas
            </label>
            <input
              id="sp-prize-input"
              type="text"
              required
              bind:value={spPrizeTitle}
              class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
            />
          </div>

          <div>
            <label for="sp-desc-input" class="block font-mono text-xs font-bold uppercase text-[#141413] dark:text-stone-200 mb-1">
              Aprašymas
            </label>
            <textarea
              id="sp-desc-input"
              rows="3"
              required
              bind:value={spDescription}
              class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] p-3 text-sm font-medium text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
            ></textarea>
          </div>

          <div class="flex gap-2">
            <button
              type="submit"
              class="flex-1 rounded-sm border border-[#14532D] bg-[#14532D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534] dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#052E16]"
            >
              {editingSponsorId ? 'Atnaujinti' : 'Pridėti'}
            </button>
            {#if editingSponsorId}
              <button
                type="button"
                on:click={resetSponsorForm}
                class="rounded-sm border border-stone-400 px-4 py-2.5 text-xs font-bold uppercase text-[#141413] dark:border-stone-600 dark:text-white"
              >
                Atšaukti
              </button>
            {/if}
          </div>
        </form>

        <div class="lg:col-span-7 space-y-2.5">
          {#each $appState.sponsors as sp (sp.id)}
            <div
              class="flex items-start justify-between gap-4 rounded-sm border border-stone-400 bg-white p-4 dark:border-stone-700 dark:bg-[#191C1A]"
            >
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-display font-bold text-sm text-[#141413] dark:text-white">{sp.name}</span>
                  <span class="rounded-sm border border-stone-400 bg-[#F5F4F0] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-stone-200">
                    {sp.tier}
                  </span>
                </div>
                <p class="mt-1 text-xs font-bold text-[#14532D] dark:text-[#4ADE80]">{sp.prizeTitle}</p>
                <p class="mt-1 text-xs font-medium text-[#292524] dark:text-stone-300">{sp.description}</p>
              </div>

              <div class="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  on:click={() => startEditSponsor(sp)}
                  aria-label="Redaguoti rėmėją {sp.name}"
                  class="rounded-sm p-2 text-[#44403C] hover:bg-[#EAE8E1] dark:text-stone-300 dark:hover:bg-[#222623]"
                >
                  <Pencil class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  on:click={() => deleteSponsor(sp.id)}
                  aria-label="Ištrinti rėmėją {sp.name}"
                  class="rounded-sm p-2 text-[#44403C] hover:bg-red-100 hover:text-[#B91C1C] dark:text-stone-300 dark:hover:bg-red-950"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </div>
          {/each}
        </div>
      </div>

    {:else if adminTab === 'feedback'}
      <div
        class="rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A]"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 class="font-display text-base font-bold text-[#141413] dark:text-white">
            Atsiliepimai ({filteredFeedbacks.length})
          </h2>

          <select
            aria-label="Filtruoti pagal amžių"
            bind:value={feedbackAgeFilter}
            class="rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-1.5 font-mono text-xs font-bold text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-white"
          >
            <option value="Visi">Visos grupės</option>
            <option value="<18">&lt;18</option>
            <option value="18–25">18–25</option>
            <option value="26–40">26–40</option>
            <option value="41–60">41–60</option>
            <option value="60+">60+</option>
          </select>
        </div>

        {#if filteredFeedbacks.length === 0}
          <p class="text-sm font-semibold text-[#44403C] dark:text-stone-300 py-8 text-center">
            Atsiliepimų nerasta.
          </p>
        {:else}
          <div class="space-y-2.5">
            {#each filteredFeedbacks as fb (fb.id)}
              <div
                class="rounded-sm border border-stone-300 bg-[#F5F4F0] p-4 dark:border-stone-700 dark:bg-[#111312]"
              >
                <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <div class="flex items-center gap-2">
                    <span class="rounded-sm border border-[#14532D] bg-[#E6EFE9] px-2 py-0.5 font-bold text-[#14532D] dark:border-[#4ADE80] dark:bg-[#17281E] dark:text-[#4ADE80]">
                      {fb.ageGroup}
                    </span>
                    <span class="font-bold text-[#141413] dark:text-white">
                      {fb.rating} / 5 ★
                    </span>
                  </div>
                  <span class="font-medium text-[#44403C] dark:text-stone-300">{formatLtDateTime(fb.createdAt)}</span>
                </div>
                <p class="mt-2 text-sm font-medium text-[#141413] dark:text-stone-100">{fb.suggestion}</p>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>
{/if}
