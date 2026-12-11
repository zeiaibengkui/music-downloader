<script setup lang="ts">
const { checkAccess } = useAccess()

onMounted(() => checkAccess())
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <DownloadPaywall />
  </UApp>
</template>
