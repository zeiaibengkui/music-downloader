<script setup lang="ts">
const { loadSources } = useMusicApp()

onMounted(() => loadSources())
</script>

<template>
  <div class="min-h-screen bg-default text-default">
    <AppSidebar />
    <div class="lg:pl-64">
      <MobileHeader />
      <main class="mx-auto min-h-screen w-full max-w-[100rem] px-4 pb-36 sm:px-6 lg:px-10">
        <slot />
      </main>
    </div>
    <PlayerBar />
  </div>
</template>
