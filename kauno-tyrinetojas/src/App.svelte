<script>
  import { onMount, onDestroy } from 'svelte';
  import Navigation from './components/Navigation.svelte';
  import ToastContainer from './components/ToastContainer.svelte';
  import MapExplorer from './components/MapExplorer.svelte';
  import LeaderboardView from './components/LeaderboardView.svelte';
  import PrizesView from './components/PrizesView.svelte';
  import AdminPanel from './components/AdminPanel.svelte';

  let activeTab = 'map';
  let isAdminRoute = false;

  function syncRouteFromUrl() {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname.replace(/\/+$/, '');
    const hash = window.location.hash;
    isAdminRoute = path === '/admin' || hash === '#/admin' || hash === '#admin';
  }

  function exitAdminRoute() {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
    isAdminRoute = false;
    activeTab = 'map';
  }

  onMount(() => {
    syncRouteFromUrl();
    window.addEventListener('popstate', syncRouteFromUrl);
    window.addEventListener('hashchange', syncRouteFromUrl);
  });

  onDestroy(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', syncRouteFromUrl);
      window.removeEventListener('hashchange', syncRouteFromUrl);
    }
  });
</script>

<div class="min-h-screen bg-[#F5F4F0] text-[#141413] dark:bg-[#111312] dark:text-[#F2F2EE] pb-24 md:pb-12">
  {#if !isAdminRoute}
    <Navigation bind:activeTab />
  {/if}
  <ToastContainer />

  <main class="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
    {#if isAdminRoute}
      <AdminPanel onExit={exitAdminRoute} />
    {:else if activeTab === 'map'}
      <MapExplorer />
    {:else if activeTab === 'leaderboard'}
      <LeaderboardView />
    {:else if activeTab === 'prizes'}
      <PrizesView />
    {/if}
  </main>
</div>
