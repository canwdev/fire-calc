<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, provide, ref } from 'vue'
import { financialStoreKey } from './types'
import { useFinancialData } from './useFinancialData'
import { setTheme, themeId, themes } from '@/theme'
import logoUrl from '@/assets/logo.svg'

const store = useFinancialData()
provide(financialStoreKey, store)

const { dropZoneRef, isOverDropZone, isSupported, fileHandle, status } = store

const tabs = [
  { key: 'fin', label: '资产' },
  { key: 'plan', label: 'FIRE 规划' },
  { key: 'items', label: '物品' },
  { key: 'json', label: 'JSON' },
]
const activeTab = ref('fin')
const gistOpen = ref(false)
const posterOpen = ref(false)

// 各标签页按需加载：ECharts、CodeMirror 等大依赖不进首屏主包
const panels = {
  fin: defineAsyncComponent(() => import('./FinancialPanel.vue')),
  plan: defineAsyncComponent(() => import('./PlanPanel.vue')),
  items: defineAsyncComponent(() => import('./ItemsPanel.vue')),
  json: defineAsyncComponent(() => import('./JsonPanel.vue')),
}
const activePanel = computed(() => panels[activeTab.value as keyof typeof panels])

const GistDialog = defineAsyncComponent(() => import('./GistDialog.vue'))
const PosterDialog = defineAsyncComponent(() => import('./PosterDialog.vue'))

function switchTab(key: string) {
  activeTab.value = key
  nextTick(() => {
    window.dispatchEvent(new Event('resize'))
  })
}

function loadExampleData() {
  if (window.confirm('确定加载完整示例数据？当前数据将被覆盖。'))
    store.loadExample()
}

function clearData() {
  if (window.confirm('确定清空所有数据？该操作不可撤销。'))
    store.clearData()
}
</script>

<template>
  <div ref="dropZoneRef" class="fire-calc" :class="{ 'is-dragging': isOverDropZone }">
    <h1>
      <img class="title-logo" :src="logoUrl" alt="" aria-hidden="true">
      FIRE Calculator
    </h1>

    <div class="toolbar">
      <button class="a-button" @click="store.openFile">打开 JSON</button>
      <button v-if="isSupported && fileHandle" class="a-button" @click="store.saveFile">保存</button>
      <button class="a-button" @click="store.saveAsFile">另存为新 JSON</button>
      <button class="a-button" @click="gistOpen = true">Gist</button>
      <button class="a-button" @click="posterOpen = true">海报</button>
      <span class="status">{{ status }}</span>
      <button class="a-button toolbar-end" @click="loadExampleData">示例</button>
      <button class="a-button danger" @click="clearData">清空</button>
      <div class="theme-switcher" role="group" aria-label="主题切换">
        <span class="theme-label">主题</span>
        <button
          v-for="t in themes"
          :key="t.id"
          type="button"
          :class="{ active: themeId === t.id }"
          :title="t.description"
          :aria-pressed="themeId === t.id"
          @click="setTheme(t.id)"
        >
          <span class="swatch" :style="{ background: `linear-gradient(135deg, ${t.swatch[0]} 0 50%, ${t.swatch[1]} 50% 100%)` }" />
          {{ t.shortLabel }}
        </button>
      </div>
    </div>

    <div class="tabs">
      <button v-for="t in tabs" :key="t.key" :class="{ active: activeTab === t.key }" @click="switchTab(t.key)">
        {{ t.label }}
      </button>
    </div>

    <div v-if="isOverDropZone" class="drop-hint">松开以加载 JSON 文件</div>

    <KeepAlive>
      <component :is="activePanel" :key="activeTab" />
    </KeepAlive>

    <GistDialog v-if="gistOpen" v-model:open="gistOpen" />
    <PosterDialog v-if="posterOpen" v-model:open="posterOpen" />
  </div>
</template>

<style lang="scss">
.fire-calc {
  color: var(--ink);
  background: var(--bg);
  padding: 28px 36px 48px;
  min-height: 100vh;
  box-sizing: border-box;
  font-family: var(--font-sans);

  * {
    box-sizing: border-box;
  }

  h1 {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 22px;
    font-weight: 700;
    margin: 0 0 18px;
    letter-spacing: -0.015em;
    color: var(--ink);

    .title-logo {
      display: block;
      width: 1.32em;
      height: 1.32em;
      flex: 0 0 auto;
    }
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 18px;
    flex-wrap: wrap;

    .status {
      font-size: 12px;
      color: var(--muted);
      margin-left: 2px;
    }

    // 示例 / 清空 / 主题切换 靠右显示
    .toolbar-end {
      margin-left: auto;
    }
  }

  .a-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 32px;
    padding: 0 12px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-control);
    cursor: pointer;
    background: var(--surface);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    color: var(--ink-2);
    white-space: nowrap;
    transition: background-color 0.15s, border-color 0.15s, color 0.15s;

    &:hover {
      background: var(--surface-hover);
      color: var(--ink);
      border-color: var(--line-strong);
    }

    &:active {
      transform: translateY(0.5px);
    }

    &:focus-visible {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px var(--focus-ring);
    }

    &.primary {
      border-color: var(--primary);
      background: var(--primary);
      color: var(--on-primary);

      &:hover {
        border-color: var(--primary-hover);
        background: var(--primary-hover);
        color: var(--on-primary);
      }
    }

    &.danger {
      color: var(--negative);

      &:hover {
        border-color: var(--error-border);
        background: var(--error-bg);
        color: var(--negative);
      }
    }
  }

  .theme-switcher {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--line);
    border-radius: var(--radius-control);
    background: var(--surface-alt);

    .theme-label {
      font-size: 11px;
      color: var(--muted);
      padding: 0 6px 0 5px;
      user-select: none;
    }

    button {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border: none;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 12px;
      font-weight: 500;
      padding: 4px 8px;
      border-radius: calc(var(--radius-control) - 2px);
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s, color 0.15s;

      &:hover {
        color: var(--ink);
        background: var(--surface-hover);
      }

      &:focus-visible {
        outline: none;
        box-shadow: 0 0 0 2px var(--focus-ring);
      }

      &.active {
        color: var(--ink);
        background: var(--primary-soft);
        font-weight: 600;
      }
    }

    .swatch {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex: none;
      border: 1px solid var(--line-strong);
    }
  }

  .tabs {
    display: flex;
    gap: 2px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 24px;

    button {
      appearance: none;
      border: none;
      border-bottom: 2px solid transparent;
      background: none;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      color: var(--muted);
      padding: 9px 14px 8px;
      cursor: pointer;
      border-radius: 0;
      margin-bottom: -1px;
      transition: color 0.15s, border-color 0.15s, background-color 0.15s;

      &:hover {
        color: var(--ink);
        background: var(--surface-hover);
      }

      &:focus-visible {
        outline: none;
        box-shadow: 0 0 0 2px var(--focus-ring);
      }

      &.active {
        color: var(--tab-active-color);
        border-bottom-color: var(--tab-active-border);
        font-weight: 600;
      }
    }
  }

  .drop-hint {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--primary-soft);
    border: 2px dashed var(--primary);
    font-size: 18px;
    font-weight: 600;
    color: var(--primary);
    z-index: 50;
    pointer-events: none;
  }

  .split {
    display: flex;
    gap: 24px;
    align-items: flex-start;

    >div {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    >div:last-child {
      position: sticky;
      top: 16px;
      align-self: flex-start;
    }
  }

  @media (max-width: 900px) {
    padding: 14px 12px 32px;

    h1 {
      font-size: 19px;
      margin-bottom: 14px;
    }

    .toolbar {
      gap: 6px;
      margin-bottom: 14px;
    }

    .theme-switcher {
      .theme-label {
        display: none;
      }
    }

    .tabs {
      margin-bottom: 16px;

      button {
        padding: 8px 12px;
      }
    }

    .card-title {
      padding: 9px 12px;
    }

    .split {
      flex-direction: column;
      gap: 16px;
      align-items: stretch;

      >div:last-child {
        position: static;
        align-self: stretch;
      }
    }

    // 表格不限制宽度，超出容器时可左右滚动
    .table-scroll {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }

    table {
      width: max-content;
      min-width: 100%;
    }

    // 列不被压塌：给单元格一个最小宽度并禁止换行，超出容器时左右滚动
    th,
    td {
      min-width: 72px;
      padding: 7px 10px;
      white-space: nowrap;
    }

    // 备注允许换行并限宽，避免长文本把表格撑得过宽
    .remark {
      min-width: 120px;
      max-width: 200px;
      white-space: pre-line;
    }
  }

  .card {
    border: 1px solid var(--line);
    border-radius: var(--radius-card);
    background: var(--surface);
    box-shadow: var(--shadow-card);
    overflow: hidden;
  }

  .card-title {
    font-size: var(--card-title-size);
    font-weight: var(--card-title-weight);
    color: var(--card-title-color);
    background: var(--card-title-bg);
    padding: 11px 16px;
    border-bottom: 1px solid var(--card-title-border);
    letter-spacing: var(--card-title-spacing);
    line-height: 1.4;
  }

  .badge {
    display: inline-block;
    font-size: 11px;
    font-weight: 500;
    color: var(--muted);
    background: var(--surface-alt);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 1px 8px;
    margin-left: 8px;
    letter-spacing: 0;
    vertical-align: middle;
  }

  .chart {
    height: 330px;
  }

  .chart-tall {
    height: 390px;
  }

  .table-scroll {
    overflow: auto;

    .a-button {
      height: 28px;
      padding: 0 10px;
      font-size: 12px;
    }

    .a-button + .a-button {
      margin-left: 6px;
    }
  }

  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 13px;
  }

  th {
    text-align: left;
    font-weight: 600;
    color: var(--table-header-color);
    background: var(--table-header-bg);
    font-size: 11.5px;
    letter-spacing: 0.04em;
    border-bottom: 1px solid var(--table-header-border);
    padding: 9px 12px;
    white-space: nowrap;
  }

  thead th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--table-header-bg);
  }

  td {
    padding: 9px 12px;
    border-bottom: 1px solid var(--table-border);
    vertical-align: top;
    color: var(--ink-2);
    white-space: nowrap;
  }

  tbody tr:nth-child(even) > td {
    background: var(--table-stripe);
  }

  tbody tr:hover > td {
    background: var(--table-hover);
  }

  tr:last-child td {
    border-bottom: none;
  }

  .num {
    font-variant-numeric: tabular-nums;
    text-align: right;
    white-space: nowrap;
  }

  .num.neg {
    color: var(--negative);
  }

  tr.clickable {
    cursor: pointer;
  }

  tr.clickable .chevron {
    display: inline-block;
    color: var(--muted);
    margin-right: 6px;
    font-size: 14px;
    transition: transform 0.15s;
  }

  tr.clickable.open .chevron {
    transform: rotate(90deg);
  }

  tr.row-highlight>td {
    animation: rowFlash 2.2s ease-out;
  }

  @keyframes rowFlash {
    0% {
      background-color: var(--highlight-bg);
    }

    100% {
      background-color: transparent;
    }
  }

  tr.detail-row td {
    background: var(--detail-bg);
    padding: 6px 10px;
  }

  tr.detail-row:hover td {
    background: var(--detail-bg);
  }

  tr.detail-row .inner {
    padding: 2px 14px 14px 34px;
  }

  .sub-table {
    width: 100%;
    font-size: 12.5px;
  }

  .sub-table th {
    font-size: 11px;
    padding: 6px 10px;
    background: var(--subtable-head-bg);
    border-bottom: 1px solid var(--table-header-border);
    border-radius: 4px;
  }

  .sub-table td {
    padding: 6px 10px;
    border-bottom: 1px solid var(--table-border);
  }

  .sub-table tr.subtotal td {
    border-top: 1px solid var(--line-strong);
    border-bottom: none;
    background: var(--detail-bg);
    color: var(--ink);
    font-weight: 600;
  }

  .remark {
    color: var(--ink-2);
    min-width: 110px;
    white-space: pre-line;
    word-break: break-word;
  }

  .empty {
    color: var(--muted);
    font-style: italic;
  }

  .tips {
    font-size: 12px;
    color: var(--muted);
    line-height: 1.8;
    margin-top: 20px;
    padding: 14px 0 0;
    border-top: 1px solid var(--line);
    white-space: pre-line;
    word-break: break-word;
  }

  .plan-form {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .pf-row {
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 12px;

    >span {
      color: var(--ink-2);
      font-weight: 600;
    }

    input,
    select {
      height: 34px;
      border: 1px solid var(--input-border);
      border-radius: var(--radius-control);
      padding: 0 10px;
      font: inherit;
      font-size: 13px;
      color: var(--ink);
      background: var(--input-bg);
      transition: border-color 0.15s, box-shadow 0.15s;

      &:focus {
        outline: none;
        border-color: var(--input-focus);
        box-shadow: 0 0 0 3px var(--focus-ring);
      }
    }

    small {
      color: var(--muted);
      font-size: 11.5px;
      line-height: 1.5;
    }
  }

  .metric-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    padding: 16px;
  }

  .metric {
    border: 1px solid var(--line);
    border-radius: var(--radius-control);
    padding: 12px 14px;
    background: var(--surface-alt);

    .m-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
      letter-spacing: 0.04em;
    }

    .m-value {
      font-size: 19px;
      font-weight: 700;
      margin-top: 5px;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
      word-break: break-all;
    }

    .m-sub {
      font-size: 11.5px;
      color: var(--muted);
      margin-top: 4px;
      line-height: 1.5;
    }
  }
}

// 主题特征微调
html[data-theme='crimson'] .fire-calc {
  h1 {
    letter-spacing: 0.01em;
  }

  .card-title {
    letter-spacing: 0.1em;
  }

  .tabs button.active {
    font-weight: 700;
  }
}

html[data-theme='editorial'] .fire-calc {
  h1 {
    font-size: 21px;
    font-weight: 800;
    letter-spacing: 0.01em;
  }

  .card {
    box-shadow: none;
  }

  .card-title {
    border-bottom-width: 2px;
    padding-bottom: 10px;
  }

  .tabs button {
    border-bottom-width: 3px;
    padding-bottom: 7px;
    margin-bottom: -2px;
  }

  .tabs button.active {
    font-weight: 700;
  }

  thead th {
    letter-spacing: 0.02em;
  }

  .metric {
    border-radius: 0;
    background: transparent;
  }

  .badge {
    border-radius: 0;
    background: transparent;
  }

  .tips {
    border-top-color: var(--line-strong);
  }
}

html[data-theme='saas'] .fire-calc {
  h1 {
    letter-spacing: -0.02em;
  }

  .tabs {
    display: inline-flex;
    gap: 4px;
    padding: 4px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface-alt);

    button {
      border: none;
      border-radius: 8px;
      padding: 7px 16px;
      margin: 0;

      &:hover {
        background: var(--surface-hover);
      }

      &.active {
        color: var(--primary);
        background: var(--surface);
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.10), 0 1px 2px rgba(15, 23, 42, 0.06);
      }
    }
  }

  .metric {
    background: var(--surface);
    border-left: 3px solid var(--primary);
  }
}

html[data-theme='aurora'] .fire-calc {
  // 复刻海报背景：深海夜幕 + 右上翡翠极光 + 左下天青微光
  background:
    radial-gradient(560px 340px at 100% 0%, rgba(52, 211, 153, 0.10), transparent 70%),
    radial-gradient(520px 380px at 0% 26%, rgba(56, 189, 248, 0.07), transparent 70%),
    linear-gradient(180deg, #0a1222 0%, #0b1526 55%, #0d1729 100%);

  h1 {
    letter-spacing: 0.01em;
  }

  .card {
    background: rgba(255, 255, 255, 0.045);
    border-color: rgba(255, 255, 255, 0.085);
    backdrop-filter: blur(10px);
  }

  .card-title {
    text-transform: uppercase;
    background: var(--card-title-bg);
  }

  .a-button.primary {
    font-weight: 600;
  }
}
</style>
