<script>
  import { onMount, onDestroy } from 'svelte';
  import L from 'leaflet';
  import { appState, recordDiscovery, addToast } from '../stores/appStore.js';
  import {
    KAUNAS_CENTER,
    APPROX_ZONE_RADIUS_METERS,
    PROXIMITY_CLAMP_METERS,
    calculateDistanceMeters,
    getApproximateZoneCenter,
    offsetCoordinatesByDistance,
    getZoneVisualStyle,
    compressImageFile,
  } from '../utils/geo.js';
  import { formatPoints, formatLtDateTime, escapeXml } from '../utils/lt.js';
  import {
    SlidersHorizontal,
    Camera,
    CheckCircle2,
    X,
    LocateFixed,
    RefreshCw,
  } from 'lucide-svelte';

  let mapContainer;
  let leafletMap = null;
  let tileLayer = null;
  let leafletLayers = {};
  let leafletUserMarker = null;

  let realGpsCoords = null;
  let gpsAccuracyMeters = null;
  let geoWatchId = null;
  let gpsState = 'loading'; // 'loading' | 'active' | 'denied' | 'unavailable' | 'timeout'

  let simulatorEnabled = false;
  let simLocationId = '';
  let simDistanceMeters = 750;

  let selectedLocationId = null;
  let isUploadingPhoto = false;
  let fileInputEl;

  $: locations = $appState.locations;
  $: completed = $appState.completed;
  $: isDark = $appState.theme === 'dark';

  $: if (locations.length > 0 && !locations.some((l) => l.id === simLocationId)) {
    simLocationId = locations[0].id;
  }

  $: effectiveCoords = (() => {
    if (simulatorEnabled && simLocationId) {
      const target = locations.find((l) => l.id === simLocationId);
      if (target) {
        return offsetCoordinatesByDistance({ lat: target.lat, lng: target.lng }, simDistanceMeters);
      }
    }
    return realGpsCoords;
  })();

  $: gpsStatusText = simulatorEnabled
    ? 'Simuliatorius aktyvus'
    : realGpsCoords
      ? gpsAccuracyMeters !== null && gpsAccuracyMeters > 100
        ? `GPS aktyvus (±${Math.round(gpsAccuracyMeters)} m · silpnas)`
        : 'GPS aktyvus'
      : gpsState === 'denied'
        ? 'GPS užblokuotas naršyklėje'
        : gpsState === 'timeout'
          ? 'GPS signalas per lėtas'
          : gpsState === 'unavailable'
            ? 'GPS nepasiekiamas įrenginyje'
            : 'Nustatoma vieta...';

  $: selectedLocation = locations.find((l) => l.id === selectedLocationId) || null;
  $: selectedCompleted = selectedLocation ? completed[selectedLocation.id] : null;
  $: selectedDistanceMeters =
    selectedLocation && effectiveCoords
      ? calculateDistanceMeters(effectiveCoords, { lat: selectedLocation.lat, lng: selectedLocation.lng })
      : null;
  $: isWithin50m = selectedDistanceMeters !== null && selectedDistanceMeters <= PROXIMITY_CLAMP_METERS;

  $: if (leafletMap) {
    updateLeafletThemeTiles(isDark);
    renderLeafletLayers(locations, completed, effectiveCoords, isDark, selectedLocationId);
  }

  function focusSimulatorTarget() {
    const target = locations.find((l) => l.id === simLocationId);
    if (!target || !leafletMap) return;
    leafletMap.flyTo([target.lat, target.lng], 14, { duration: 0.6 });
  }

  function stopGpsWatch() {
    if (geoWatchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(geoWatchId);
      geoWatchId = null;
    }
  }

  function handleGpsSuccess(pos) {
    realGpsCoords = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
    };
    gpsAccuracyMeters = Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null;
    gpsState = 'active';
  }

  function startWatch(highAccuracy) {
    stopGpsWatch();
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      gpsState = 'unavailable';
      return;
    }

    geoWatchId = navigator.geolocation.watchPosition(
      handleGpsSuccess,
      (err) => {
        if (err?.code === 1) {
          gpsState = 'denied';
          stopGpsWatch();
          return;
        }
        if (highAccuracy) {
          // Fallback to network/low-accuracy watch for desktops/laptops
          startWatch(false);
        } else if (!realGpsCoords) {
          gpsState = err?.code === 3 ? 'timeout' : 'unavailable';
        }
      },
      {
        enableHighAccuracy: highAccuracy,
        timeout: highAccuracy ? 12000 : 15000,
        maximumAge: highAccuracy ? 15000 : 60000,
      }
    );
  }

  function requestGpsLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      gpsState = 'unavailable';
      return;
    }
    gpsState = realGpsCoords ? 'active' : 'loading';

    // Immediate low-accuracy kick so browsers with location permission resolve quickly
    navigator.geolocation.getCurrentPosition(
      handleGpsSuccess,
      (err) => {
        if (err?.code === 1) {
          gpsState = 'denied';
          stopGpsWatch();
        } else if (!realGpsCoords) {
          gpsState = err?.code === 3 ? 'timeout' : 'unavailable';
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );

    startWatch(true);
  }

  function initLeafletMap() {
    if (!mapContainer || leafletMap) return;

    leafletMap = L.map(mapContainer, {
      center: [KAUNAS_CENTER.lat, KAUNAS_CENTER.lng],
      zoom: 13,
      zoomControl: false,
    });

    L.control.zoom({ position: 'topright' }).addTo(leafletMap);
    updateLeafletThemeTiles(isDark);
    renderLeafletLayers(locations, completed, effectiveCoords, isDark, selectedLocationId);
  }

  function updateLeafletThemeTiles(dark) {
    if (!leafletMap) return;
    const url = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    if (tileLayer) {
      const container = tileLayer.getContainer?.();
      if (container) {
        container.classList.toggle('leaflet-tile-dark', dark);
        container.classList.toggle('leaflet-tile-light', !dark);
      }
      return;
    }

    tileLayer = L.tileLayer(url, {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
      className: dark ? 'leaflet-tile-dark' : 'leaflet-tile-light',
    }).addTo(leafletMap);

    tileLayer.on('tileerror', () => {
      addToast('warning', 'Žemėlapio sluoksnis nepasiekiamas');
    });
  }

  function renderLeafletLayers(locs, compMap, userPos, dark, activeId) {
    if (!leafletMap) return;

    Object.values(leafletLayers).forEach((layer) => leafletMap.removeLayer(layer));
    leafletLayers = {};

    locs.forEach((loc) => {
      if (!Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return;
      const isDone = Boolean(compMap[loc.id]);

      if (isDone) {
        const pinIcon = L.divIcon({
          className: 'custom-kaunas-pin',
          html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:2px;background:#14532D;border:2px solid #ffffff;color:#fff;font-weight:700;font-size:13px;">✓</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        const marker = L.marker([loc.lat, loc.lng], { icon: pinIcon }).addTo(leafletMap);
        marker.on('click', () => {
          selectedLocationId = loc.id;
        });
        leafletLayers[`pin-${loc.id}`] = marker;
      } else {
        const approxCenter = getApproximateZoneCenter(loc.id, { lat: loc.lat, lng: loc.lng });
        const dist = userPos ? calculateDistanceMeters(userPos, { lat: loc.lat, lng: loc.lng }) : Infinity;
        const style = getZoneVisualStyle(dist, dark);

        const circle = L.circle([approxCenter.lat, approxCenter.lng], {
          radius: APPROX_ZONE_RADIUS_METERS,
          color: style.strokeColor,
          fillColor: style.fillColor,
          fillOpacity: activeId === loc.id ? Math.min(style.fillOpacity + 0.14, 0.45) : style.fillOpacity,
          weight: activeId === loc.id ? style.weight + 1.2 : style.weight,
          dashArray: dist <= PROXIMITY_CLAMP_METERS ? null : '5 5',
        }).addTo(leafletMap);

        circle.on('click', () => {
          selectedLocationId = loc.id;
        });

        const safeDistrict = escapeXml(loc.district || '');
        const labelIcon = L.divIcon({
          className: 'zone-district-label',
          html: `<div style="pointer-events:none;white-space:nowrap;padding:2px 7px;border-radius:2px;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:700;background:${
            dark ? '#111312' : '#FFFFFF'
          };color:${dark ? '#F2F2EE' : '#141413'};border:1.5px solid ${style.strokeColor};transform:translate(-50%,-50%);">${safeDistrict} · ${loc.points}</div>`,
          iconSize: [0, 0],
        });
        const labelMarker = L.marker([approxCenter.lat, approxCenter.lng], {
          icon: labelIcon,
          interactive: false,
        }).addTo(leafletMap);

        leafletLayers[`zone-${loc.id}`] = circle;
        leafletLayers[`lbl-${loc.id}`] = labelMarker;
      }
    });

    if (userPos) {
      const userIcon = L.divIcon({
        className: 'kaunas-user-dot',
        html: `<div style="position:relative;width:18px;height:18px;">
          <div style="position:absolute;inset:-5px;border-radius:9999px;background:rgba(20,83,45,0.28);"></div>
          <div style="width:18px;height:18px;border-radius:9999px;background:#14532D;border:2.5px solid #FFFFFF;"></div>
        </div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      if (leafletUserMarker) {
        leafletUserMarker.setLatLng([userPos.lat, userPos.lng]);
      } else {
        leafletUserMarker = L.marker([userPos.lat, userPos.lng], {
          icon: userIcon,
          zIndexOffset: 1000,
        }).addTo(leafletMap);
      }
    } else if (leafletUserMarker) {
      leafletMap.removeLayer(leafletUserMarker);
      leafletUserMarker = null;
    }
  }

  function centerOnUser() {
    if (!leafletMap) return;
    const target = effectiveCoords || KAUNAS_CENTER;
    leafletMap.flyTo([target.lat, target.lng], 14, { duration: 0.5 });
  }

  async function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    const targetLocation = selectedLocation;
    const currentPos = effectiveCoords ? { ...effectiveCoords } : null;

    if (!file || !targetLocation) return;
    if (!file.type.startsWith('image/')) {
      addToast('error', 'Netinkamas failas', 'Pasirinkite nuotraukos failą.');
      if (fileInputEl) fileInputEl.value = '';
      return;
    }
    if (!currentPos) {
      addToast('error', 'Nėra GPS signalo', 'Įjunkite GPS arba naudokite simuliatorių.');
      if (fileInputEl) fileInputEl.value = '';
      return;
    }

    isUploadingPhoto = true;
    try {
      const distance = calculateDistanceMeters(currentPos, {
        lat: targetLocation.lat,
        lng: targetLocation.lng,
      });

      if (distance > PROXIMITY_CLAMP_METERS) {
        addToast('error', 'Esate per toli', 'Priartėkite į 50 m raudonąją zoną.');
        return;
      }

      const compressedDataUrl = await compressImageFile(file);
      recordDiscovery(targetLocation, compressedDataUrl, distance);
    } catch (err) {
      addToast('error', 'Nepavyko įkelti nuotraukos', err?.message || 'Bandykite dar kartą.');
    } finally {
      isUploadingPhoto = false;
      if (fileInputEl) fileInputEl.value = '';
    }
  }

  onMount(() => {
    initLeafletMap();
    requestGpsLocation();
  });

  onDestroy(() => {
    stopGpsWatch();
    if (leafletMap) {
      leafletMap.remove();
      leafletMap = null;
    }
  });
</script>

<div class="relative flex flex-col gap-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <div
        class="flex items-center gap-2 rounded-sm border border-stone-400 bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#141413] dark:border-stone-700 dark:bg-[#191C1A] dark:text-white"
      >
        <span
          class="inline-block h-2 w-2 rounded-full
          {effectiveCoords ? 'bg-[#15803D] dark:bg-[#4ADE80]' : 'bg-[#B45309] dark:bg-amber-400'}"
        ></span>
        <span>{gpsStatusText}</span>
      </div>

      {#if !simulatorEnabled && !realGpsCoords}
        <button
          type="button"
          on:click={requestGpsLocation}
          class="inline-flex items-center gap-1.5 rounded-sm border border-stone-400 bg-white px-2.5 py-1.5 text-xs font-bold text-[#141413] hover:bg-[#EAE8E1] dark:border-stone-600 dark:bg-[#191C1A] dark:text-white dark:hover:bg-[#222623]"
        >
          <RefreshCw class="h-3.5 w-3.5" />
          Bandyti dar kartą
        </button>
      {/if}
    </div>

    <button
      type="button"
      on:click={centerOnUser}
      class="inline-flex items-center gap-1.5 rounded-sm border border-[#141413] bg-[#141413] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#292524] dark:border-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#111312]"
    >
      <LocateFixed class="h-3.5 w-3.5" />
      Mano vieta
    </button>
  </div>

  <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
    <div
      class="relative overflow-hidden rounded-sm border border-stone-400 bg-white dark:border-stone-700 dark:bg-[#191C1A]
      {selectedLocation ? 'lg:col-span-7 xl:col-span-8' : 'lg:col-span-12'}"
    >
      <div bind:this={mapContainer} class="h-[440px] sm:h-[520px] w-full"></div>

      <div
        class="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-3 rounded-sm border border-stone-500 bg-white/95 px-3 py-1.5 font-mono text-[11px] font-bold text-[#141413] dark:border-stone-600 dark:bg-[#111312]/95 dark:text-white"
      >
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-sm bg-[#15803D] dark:bg-[#22C55E]"></span>
          &gt;800m
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-sm bg-[#D97706]"></span>
          Artėjate
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-sm bg-[#DC2626]"></span>
          ≤50m
        </span>
      </div>
    </div>

    {#if selectedLocation}
      <aside
        class="lg:col-span-5 xl:col-span-4 flex flex-col justify-between rounded-sm border border-stone-400 bg-white p-5 dark:border-stone-700 dark:bg-[#191C1A]"
      >
        <div>
          <div class="flex items-start justify-between gap-3 border-b border-stone-300 pb-3 dark:border-stone-700">
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold uppercase">
              <span class="rounded-sm border border-stone-400 bg-[#F5F4F0] px-2 py-0.5 text-[#141413] dark:border-stone-600 dark:bg-[#111312] dark:text-stone-200">
                {selectedLocation.district}
              </span>
              <span
                class="rounded-sm border px-2 py-0.5
                {selectedLocation.difficulty === 'Lengvas'
                  ? 'border-[#14532D] bg-[#E6EFE9] text-[#14532D] dark:border-[#4ADE80] dark:bg-[#17281E] dark:text-[#4ADE80]'
                  : selectedLocation.difficulty === 'Vidutinis'
                    ? 'border-[#B45309] bg-[#FEF3C7] text-[#78350F] dark:border-amber-400 dark:bg-amber-950 dark:text-amber-200'
                    : 'border-[#9F1239] bg-[#FFE4E6] text-[#881337] dark:border-rose-400 dark:bg-rose-950 dark:text-rose-200'}"
              >
                {selectedLocation.difficulty} · {formatPoints(selectedLocation.points)}
              </span>
            </div>

            <button
              type="button"
              on:click={() => (selectedLocationId = null)}
              aria-label="Uždaryti kortelę"
              class="rounded-sm p-1 text-[#44403C] hover:bg-[#EAE8E1] dark:text-stone-300 dark:hover:bg-[#222623]"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div class="mt-3">
            {#if selectedCompleted}
              <div class="flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#14532D] dark:text-[#4ADE80]">
                <CheckCircle2 class="h-4 w-4 shrink-0" />
                <span>Atrasta</span>
              </div>
              <h3 class="mt-1 font-display text-xl font-bold text-[#141413] dark:text-white">
                {selectedLocation.name}
              </h3>
            {:else}
              <span class="font-mono text-xs font-bold uppercase text-[#44403C] dark:text-stone-400">
                Paieškos zona
              </span>
              <h3 class="mt-1 font-display text-xl font-bold text-[#141413] dark:text-white">
                Paslaptingas objektas
              </h3>
            {/if}
          </div>

          {#if !selectedCompleted}
            <div class="relative mt-3 h-36 overflow-hidden rounded-sm border border-stone-400 bg-stone-200 dark:border-stone-700 dark:bg-stone-900">
              <img
                src={selectedLocation.referenceImage}
                alt="Užuominos kadras"
                class="h-full w-full object-cover scale-150 blur-[6px] brightness-90"
              />
              <span
                class="absolute bottom-2 left-2 rounded-sm bg-[#141413]/90 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white"
              >
                Užuominos kadras
              </span>
            </div>
          {/if}

          <div
            class="mt-3 rounded-sm border border-stone-300 bg-[#F5F4F0] p-3.5 dark:border-stone-700 dark:bg-[#111312]"
          >
            <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#4ADE80]">
              Užuomina
            </p>
            <p class="mt-1 text-sm font-medium leading-relaxed text-[#141413] dark:text-stone-100">
              „{selectedLocation.clue}“
            </p>
          </div>

          {#if !selectedCompleted && selectedDistanceMeters !== null}
            <div
              class="mt-3 rounded-sm border-2 px-3.5 py-2.5 font-mono text-xs font-bold uppercase
              {isWithin50m
                ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#7F1D1D] dark:border-red-400 dark:bg-red-950/60 dark:text-red-100'
                : selectedDistanceMeters <= 800
                  ? 'border-[#B45309] bg-[#FFFBEB] text-[#78350F] dark:border-amber-400 dark:bg-amber-950/50 dark:text-amber-100'
                  : 'border-[#14532D] bg-[#E6EFE9] text-[#14532D] dark:border-[#4ADE80] dark:bg-[#17281E] dark:text-[#4ADE80]'}"
            >
              {#if isWithin50m}
                ≤ 50 m · Galite fotografuoti
              {:else if selectedDistanceMeters <= 800}
                ~{Math.ceil(selectedDistanceMeters / 50) * 50} m · Artėjate
              {:else}
                &gt; 800 m · Toli
              {/if}
            </div>
          {/if}

          {#if selectedCompleted}
            <div class="mt-3 space-y-2.5">
              <div class="grid grid-cols-2 gap-2">
                <div class="overflow-hidden rounded-sm border border-stone-400 dark:border-stone-700">
                  <img
                    src={selectedLocation.referenceImage}
                    alt={selectedLocation.name}
                    class="h-28 w-full object-cover"
                  />
                  <p class="border-t border-stone-300 bg-[#F5F4F0] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#141413] dark:border-stone-700 dark:bg-[#111312] dark:text-stone-200">
                    Objektas
                  </p>
                </div>
                <div class="overflow-hidden rounded-sm border border-stone-400 dark:border-stone-700">
                  <img
                    src={selectedCompleted.photoDataUrl}
                    alt="Jūsų radinio nuotrauka"
                    class="h-28 w-full object-cover"
                  />
                  <p class="border-t border-stone-300 bg-[#F5F4F0] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#14532D] dark:border-stone-700 dark:bg-[#111312] dark:text-[#4ADE80]">
                    Jūsų kadras
                  </p>
                </div>
              </div>
              <p class="font-mono text-[11px] font-semibold text-[#44403C] dark:text-stone-300">
                {formatLtDateTime(selectedCompleted.completedAt)}
              </p>
            </div>
          {/if}
        </div>

        {#if !selectedCompleted}
          <div class="mt-4 pt-3 border-t border-stone-300 dark:border-stone-700">
            <input
              bind:this={fileInputEl}
              type="file"
              accept="image/*"
              capture="environment"
              on:change={handlePhotoUpload}
              class="hidden"
            />

            <button
              type="button"
              disabled={!isWithin50m || isUploadingPhoto}
              on:click={() => fileInputEl && fileInputEl.click()}
              class="flex w-full items-center justify-center gap-2 rounded-sm border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition
              {isWithin50m
                ? 'border-[#14532D] bg-[#14532D] text-white hover:bg-[#166534] dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#052E16]'
                : 'cursor-not-allowed border-stone-400 bg-[#EAE8E1] text-stone-600 dark:border-stone-700 dark:bg-[#111312] dark:text-stone-400'}"
            >
              <Camera class="h-4 w-4" />
              {#if isUploadingPhoto}
                Apdorojama...
              {:else if isWithin50m}
                Įkelti / Fotografuoti
              {:else}
                Priartėkite iki 50 m
              {/if}
            </button>
          </div>
        {/if}
      </aside>
    {/if}
  </div>

  <section
    class="rounded-sm border border-stone-400 bg-white p-4 dark:border-stone-700 dark:bg-[#191C1A]"
  >
    <div class="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
      <div class="md:col-span-3 flex items-center gap-3">
        <label class="relative inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            bind:checked={simulatorEnabled}
            on:change={() => {
              if (simulatorEnabled) {
                selectedLocationId = simLocationId;
                focusSimulatorTarget();
              }
            }}
            class="h-4 w-4 rounded-sm border-stone-500 text-[#14532D] focus:ring-[#14532D]"
          />
          <span class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#141413] dark:text-white">
            <SlidersHorizontal class="h-3.5 w-3.5 text-[#14532D] dark:text-[#4ADE80]" />
            GPS simuliatorius
          </span>
        </label>
      </div>

      <div class="md:col-span-4">
        <select
          aria-label="Pasirinkite Kauno objektą"
          bind:value={simLocationId}
          on:change={() => {
            selectedLocationId = simLocationId;
            if (simulatorEnabled) focusSimulatorTarget();
          }}
          class="w-full rounded-sm border border-stone-400 bg-[#F5F4F0] px-3 py-2 text-sm font-semibold text-[#141413] focus:border-[#14532D] focus:outline-none dark:border-stone-600 dark:bg-[#111312] dark:text-white"
        >
          {#each locations as loc}
            <option value={loc.id}>
              {loc.name} ({loc.district} · {loc.points} tšk.)
            </option>
          {/each}
        </select>
      </div>

      <div class="md:col-span-5">
        <div class="flex items-center justify-between font-mono text-xs font-bold mb-1">
          <span class="text-[#44403C] dark:text-stone-300">ATSTUMAS</span>
          <span
            class="{simDistanceMeters <= PROXIMITY_CLAMP_METERS
              ? 'text-[#B91C1C] dark:text-red-400'
              : 'text-[#14532D] dark:text-[#4ADE80]'}"
          >
            {simDistanceMeters} m
          </span>
        </div>
        <input
          aria-label="Simuliuojamas atstumas iki tikslo"
          type="range"
          min="5"
          max="1000"
          step="5"
          bind:value={simDistanceMeters}
          disabled={!simulatorEnabled}
          class="w-full accent-[#14532D] dark:accent-[#22C55E] cursor-pointer disabled:opacity-45"
        />
      </div>
    </div>
  </section>

  <section class="mt-1">
    <div class="mb-3 flex items-baseline justify-between border-b border-stone-400 pb-2 dark:border-stone-700">
      <h2 class="font-display text-base font-bold text-[#141413] dark:text-white">
        Kauno objektai
      </h2>
      <span class="font-mono text-xs font-bold text-[#14532D] dark:text-[#4ADE80]">
        {Object.keys(completed).length}/{locations.length}
      </span>
    </div>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each locations as loc (loc.id)}
        {@const done = completed[loc.id]}
        <button
          type="button"
          on:click={() => {
            selectedLocationId = loc.id;
            const target = done ? { lat: loc.lat, lng: loc.lng } : getApproximateZoneCenter(loc.id, loc);
            if (leafletMap) leafletMap.flyTo([target.lat, target.lng], 14, { duration: 0.5 });
          }}
          class="flex flex-col overflow-hidden rounded-sm border text-left transition
          {selectedLocationId === loc.id
            ? 'border-2 border-[#14532D] bg-[#E6EFE9] dark:border-[#4ADE80] dark:bg-[#17281E]'
            : 'border-stone-400 bg-white hover:border-[#141413] dark:border-stone-700 dark:bg-[#191C1A] dark:hover:border-stone-400'}"
        >
          <div class="relative h-32 w-full overflow-hidden border-b border-stone-300 bg-stone-200 dark:border-stone-700 dark:bg-stone-900">
            <img
              src={loc.referenceImage}
              alt={done ? loc.name : 'Užuominos kadras'}
              loading="lazy"
              class="h-full w-full object-cover transition duration-300
              {done ? '' : 'scale-150 blur-[6px] brightness-90'}"
            />
            <span
              class="absolute top-2 right-2 rounded-sm px-2 py-0.5 font-mono text-[11px] font-bold
              {done
                ? 'bg-[#14532D] text-white dark:bg-[#22C55E] dark:text-[#052E16]'
                : 'bg-[#141413]/90 text-white'}"
            >
              +{loc.points} TŠK
            </span>
            {#if !done}
              <span
                class="absolute bottom-2 left-2 rounded-sm bg-[#141413]/85 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white"
              >
                Užuomina
              </span>
            {/if}
          </div>

          <div class="flex flex-1 flex-col justify-between p-3.5">
            <div>
              <div class="flex items-center justify-between gap-2 font-mono text-[11px] font-bold uppercase text-[#44403C] dark:text-stone-300">
                <span>{loc.district}</span>
                <span>{loc.difficulty}</span>
              </div>
              <p class="mt-1 font-display text-sm font-bold text-[#141413] dark:text-white">
                {done ? loc.name : `Paslaptinga vieta`}
              </p>
              <p class="mt-1 line-clamp-2 text-xs font-medium text-[#292524] dark:text-stone-300">
                {loc.clue}
              </p>
            </div>
          </div>
        </button>
      {/each}
    </div>
  </section>
</div>

<style>
  :global(.leaflet-tile-dark) {
    filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%);
  }
</style>
