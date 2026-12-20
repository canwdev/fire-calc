<script setup lang="ts">
import packageJson from '../package.json'

const version = packageJson.version
const githubUrl = packageJson.repository?.url
</script>

<template>
  <RouterView />
  <footer class="app-footer">
    <span class="version">v{{ version }}</span>
    <a v-if="githubUrl" :href="githubUrl" target="_blank" rel="noopener noreferrer" class="github-link">
      GitHub
    </a>
  </footer>
</template>

<style>
html {
  position: relative;
  background: var(--bg, #f7f1ea);
}

body {
  margin: 0;
  font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
  background: var(--bg, #f7f1ea);
  color: var(--ink, #2b1512);
  touch-action: manipulation;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

* {
  box-sizing: border-box;
}

.app-footer {
  position: fixed;
  bottom: 10px;
  right: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--muted, #8b6a61);
  z-index: 100;
}

.app-footer .version {
  color: var(--muted, #8b6a61);
  opacity: 0.8;
  font-variant-numeric: tabular-nums;
}

.app-footer .github-link {
  color: var(--muted, #8b6a61);
  text-decoration: none;
  transition: color 0.2s;
}

.app-footer .github-link:hover {
  color: var(--primary, #b01f24);
}
</style>
