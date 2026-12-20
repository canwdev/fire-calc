<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import type { IFinancialEntry } from './types'
import { financialStoreKey } from './types'
import { initChartWhenReady, type Chart } from './useChart'
import { fmtNum, subtotal } from './utils'
import { useTheme } from '@/theme'

type ChartOption = Parameters<Chart['setOption']>[0]

const store = inject(financialStoreKey)!
const { data } = store
const { theme } = useTheme()

const lineRef = ref<HTMLDivElement>()
const barRef = ref<HTMLDivElement>()
const pieRef = ref<HTMLDivElement>()

let lineChart: Chart | undefined
let barChart: Chart | undefined
let pieChart: Chart | undefined

const expanded = ref<Set<string>>(new Set())
// 默认只展示最近 10 条记录；展开后保留到本次页面刷新（KeepAlive 下切换标签页也会保留）
const showAllRecords = ref(false)
const RECENT_RECORD_LIMIT = 10

type SortKey = 'date' | 'net_assets' | 'qoqDelta' | 'qoqRate'
type SortDir = 'asc' | 'desc'
// 默认按日期从新到旧
const sortKey = ref<SortKey>('date')
const sortDir = ref<SortDir>('desc')

function toggleSort(key: SortKey) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  }
  else {
    sortKey.value = key
    sortDir.value = 'desc'
  }
}

function sortIcon(key: SortKey) {
  if (sortKey.value !== key)
    return '↕'
  return sortDir.value === 'desc' ? '↓' : '↑'
}

function ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
  if (sortKey.value !== key)
    return 'none'
  return sortDir.value === 'asc' ? 'ascending' : 'descending'
}

function compareNullable(a: number | null, b: number | null, dir: number) {
  if (a == null && b == null)
    return 0
  if (a == null)
    return 1
  if (b == null)
    return -1
  return (a - b) * dir
}
const pieVisible = ref(false)
const pieTitle = ref('资产构成')
const currentPieDate = ref<string | null>(null)
const flashDate = ref('')

function toggle(date: string) {
  const s = new Set(expanded.value)
  if (s.has(date))
    s.delete(date)
  else
    s.add(date)
  expanded.value = s
}

async function flashRow(date: string) {
  toggle(date)
  flashDate.value = ''
  await nextTick()
  flashDate.value = date
}

interface IRow {
  entry: IFinancialEntry
  qoq: { delta: number, rate: number } | null
  detailSubtotal: number
}

const rows = computed<IRow[]>(() => {
  const fin = data.value.fiancial_data
  return fin.map((entry, idx) => {
    let qoq: IRow['qoq'] = null
    if (idx > 0) {
      const prev = fin[idx - 1]
      const delta = entry.net_assets - prev.net_assets
      qoq = { delta, rate: (delta / prev.net_assets) * 100 }
    }
    return {
      entry,
      qoq,
      detailSubtotal: entry.detailed_data ? subtotal(entry.detailed_data) : 0,
    }
  })
})

const sortedRows = computed(() => {
  const list = rows.value.slice()
  const key = sortKey.value
  const dir = sortDir.value === 'asc' ? 1 : -1
  list.sort((a, b) => {
    if (key === 'date')
      return a.entry.date.localeCompare(b.entry.date) * dir
    if (key === 'net_assets')
      return (a.entry.net_assets - b.entry.net_assets) * dir
    if (key === 'qoqDelta')
      return compareNullable(a.qoq?.delta ?? null, b.qoq?.delta ?? null, dir)
    return compareNullable(a.qoq?.rate ?? null, b.qoq?.rate ?? null, dir)
  })
  return list
})

const visibleRows = computed(() => {
  if (showAllRecords.value || sortedRows.value.length <= RECENT_RECORD_LIMIT)
    return sortedRows.value
  return sortedRows.value.slice(0, RECENT_RECORD_LIMIT)
})

interface IEntryDraft {
  date: string
  net_assets: string
  remark: string
  detailed_data: IDetailDraft[]
}

interface IDetailDraft {
  type: string
  net_assets: string
  not_included: boolean
  remark: string
}

const editMode = ref(false)
const draft = ref<IEntryDraft[]>([])
const editExpanded = ref<Set<number>>(new Set())

const visibleDraftRows = computed(() => {
  const list = draft.value.map((entry, index) => ({ entry, index }))
  if (showAllRecords.value || list.length <= RECENT_RECORD_LIMIT)
    return list
  return list.slice(0, RECENT_RECORD_LIMIT)
})

const recordCount = computed(() => editMode.value ? draft.value.length : rows.value.length)

function parseNum(s: string): number {
  const n = Number(s)
  return Number.isFinite(n) ? n : 0
}

function isInvalidDate(s: unknown): boolean {
  const v = String(s ?? '').trim()
  return v !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(v)
}

function isInvalidNum(s: unknown): boolean {
  const v = String(s ?? '').trim()
  return v !== '' && !Number.isFinite(Number(v))
}

function toggleEdit(idx: number) {
  const s = new Set(editExpanded.value)
  if (s.has(idx))
    s.delete(idx)
  else
    s.add(idx)
  editExpanded.value = s
}

function sortDraft() {
  const key = sortKey.value === 'net_assets' ? 'net_assets' : 'date'
  const dir = sortDir.value === 'asc' ? 1 : -1
  draft.value.sort((a, b) => {
    if (key === 'net_assets')
      return (parseNum(a.net_assets) - parseNum(b.net_assets)) * dir
    const da = a.date.trim()
    const db = b.date.trim()
    if (!da && !db)
      return 0
    if (!da)
      return 1
    if (!db)
      return -1
    return da.localeCompare(db) * dir
  })
}

function toggleEditSort(key: 'date' | 'net_assets') {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  }
  else {
    sortKey.value = key
    sortDir.value = 'desc'
  }
  sortDraft()
  editExpanded.value = new Set()
}

function enterEdit() {
  if (sortKey.value !== 'date' && sortKey.value !== 'net_assets') {
    sortKey.value = 'date'
    sortDir.value = 'desc'
  }
  draft.value = data.value.fiancial_data.map(e => ({
    date: e.date,
    net_assets: String(e.net_assets ?? ''),
    remark: e.remark ?? '',
    detailed_data: (e.detailed_data ?? []).map(d => ({
      type: d.type,
      net_assets: String(d.net_assets ?? ''),
      not_included: d.not_included ?? false,
      remark: d.remark ?? '',
    })),
  }))
  sortDraft()
  editExpanded.value = new Set()
  editMode.value = true
}

function cancelEdit() {
  editMode.value = false
  draft.value = []
  editExpanded.value = new Set()
}

function saveEdit() {
  data.value.fiancial_data = draft.value
    .filter(e => e.date.trim() !== '' && !isInvalidDate(e.date))
    .map(e => ({
      date: e.date.trim(),
      net_assets: parseNum(e.net_assets),
      remark: e.remark,
      detailed_data: (e.detailed_data ?? [])
        .filter(d => d.type.trim() !== '')
        .map(d => ({
          type: d.type.trim(),
          net_assets: parseNum(d.net_assets),
          not_included: d.not_included,
          remark: d.remark,
        })),
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
  editMode.value = false
  editExpanded.value = new Set()
}

function addEntry() {
  draft.value.unshift({
    date: '',
    net_assets: '',
    remark: '',
    detailed_data: [],
  })
  editExpanded.value = new Set()
}

function removeEntry(idx: number) {
  draft.value.splice(idx, 1)
  editExpanded.value = new Set()
}

function addDetail(entry: IEntryDraft) {
  entry.detailed_data.push({
    type: '',
    net_assets: '',
    not_included: false,
    remark: '',
  })
}

function removeDetail(entry: IEntryDraft, idx: number) {
  entry.detailed_data.splice(idx, 1)
}

function updateCharts() {
  const tc = theme.value.chart
  const fin = data.value.fiancial_data
  if (!lineChart || !barChart)
    return

  const tooltipStyle = tc
    ? {
        backgroundColor: tc.tooltipBg,
        borderColor: tc.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: tc.tooltipText, fontSize: 12 },
        extraCssText: `border-radius: 8px; box-shadow: ${theme.value.tokens.shadowPop};`,
      }
    : {}

  const dataZoom = [
    { type: 'inside' as const },
    tc
      ? {
          type: 'slider' as const,
          height: 18,
          bottom: 10,
          borderColor: tc.axis,
          backgroundColor: theme.value.tokens.surfaceAlt,
          fillerColor: tc.area,
          handleStyle: { color: tc.neutral, borderColor: tc.neutral },
          textStyle: { color: tc.text, fontSize: 10 },
          dataBackground: { lineStyle: { color: tc.split }, areaStyle: { color: tc.split } },
          selectedDataBackground: { lineStyle: { color: tc.neutral }, areaStyle: { color: tc.area } },
        }
      : { type: 'slider' as const, height: 18, bottom: 10, borderColor: '#e5e5e5' },
  ]

  lineChart.setOption({
    ...(tc ? { color: tc.palette } : {}),
    tooltip: {
      ...tooltipStyle,
      trigger: 'axis',
      axisPointer: tc ? { lineStyle: { color: tc.axis, width: 1 } } : undefined,
      valueFormatter: (v: number) => v.toLocaleString('zh-CN', { maximumFractionDigits: 2 }),
    },
    grid: { left: 60, right: 20, top: 24, bottom: 72 },
    dataZoom,
    xAxis: {
      type: 'category',
      data: fin.map(e => e.date),
      boundaryGap: false,
      axisLine: { lineStyle: { color: tc?.axis ?? '#ddd' } },
      axisLabel: { fontSize: tc ? 11 : 10, color: tc?.text ?? '#999', interval: 2, hideOverlap: tc ? true : undefined },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLabel: { fontSize: tc ? 11 : 10, color: tc?.text ?? '#999' },
      splitLine: { lineStyle: { color: tc?.split ?? '#eee' } },
    },
    series: [{
      type: 'line',
      data: fin.map(e => e.net_assets),
      smooth: true,
      showSymbol: true,
      ...(tc ? { symbolSize: 5 } : {}),
      lineStyle: { width: tc ? 2.2 : 1.6, color: tc?.history ?? '#333' },
      itemStyle: { color: tc?.history ?? '#333' },
      areaStyle: { color: tc?.area ?? 'rgba(51,51,51,0.06)' },
    }],
  }, { replaceMerge: ['series'] })

  const detailedDates: string[] = []
  const typeMap: Record<string, Record<string, number>> = {}
  fin.forEach((e) => {
    if (e.detailed_data?.length) {
      detailedDates.push(e.date)
      e.detailed_data.forEach((d) => {
        ; (typeMap[d.type] ??= {})[e.date] = d.net_assets
      })
    }
  })

  const typeSeries = Object.entries(typeMap).map(([name, vals], i) => ({
    name,
    type: 'bar' as const,
    stack: 't',
    ...(tc ? { barMaxWidth: 42, itemStyle: { color: tc.palette[i % tc.palette.length] } } : {}),
    data: detailedDates.map(d => vals[d]),
  }))

  barChart.setOption({
    ...(tc ? { color: tc.palette } : {}),
    tooltip: {
      ...tooltipStyle,
      trigger: 'axis',
      axisPointer: tc ? { lineStyle: { color: tc.axis, width: 1 } } : undefined,
    },
    legend: { top: 0, type: 'scroll', height: 40, textStyle: { fontSize: tc ? 11 : 10, color: tc?.legend ?? '#999' } },
    grid: { left: 60, right: 20, top: tc ? 56 : 52, bottom: 72 },
    dataZoom,
    xAxis: {
      type: 'category',
      data: detailedDates,
      axisLine: { lineStyle: { color: tc?.axis ?? '#ddd' } },
      axisLabel: { fontSize: tc ? 11 : 10, color: tc?.text ?? '#999', hideOverlap: tc ? true : undefined },
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: tc ? 11 : 10, color: tc?.text ?? '#999' },
      splitLine: { lineStyle: { color: tc?.split ?? '#eee' } },
    },
    series: typeSeries,
  }, { replaceMerge: ['series'] })

  if (!detailedDates.length) {
    pieVisible.value = false
    currentPieDate.value = null
    pendingPieOption = null
    pieChart?.clear()
  }
}

function pieOption(entry: IFinancialEntry): ChartOption {
  const tc = theme.value.chart
  return {
    ...(tc ? { color: tc.palette } : {}),
    tooltip: {
      ...(tc
        ? {
            backgroundColor: tc.tooltipBg,
            borderColor: tc.tooltipBorder,
            borderWidth: 1,
            textStyle: { color: tc.tooltipText, fontSize: 12 },
            extraCssText: `border-radius: 8px; box-shadow: ${theme.value.tokens.shadowPop};`,
          }
        : {}),
      trigger: 'item',
      valueFormatter: (v: number) => v.toLocaleString('zh-CN', { maximumFractionDigits: 2 }),
      formatter: '{b}<br>{c} ({d}%)',
    },
    legend: { bottom: 0, textStyle: { fontSize: tc ? 11 : 10, color: tc?.legend ?? '#999' } },
    series: [{
      type: 'pie',
      radius: ['30%', '62%'],
      center: ['50%', '44%'],
      data: (entry.detailed_data ?? []).map(d => ({ name: d.type, value: d.net_assets })),
      label: { fontSize: tc ? 11 : 10, color: tc?.text ?? '#666' },
      ...(tc ? { itemStyle: { borderColor: theme.value.tokens.surface, borderWidth: 2 } } : {}),
    }],
  }
}

let pendingPieOption: ChartOption | null = null

function showPie(date: string) {
  const entry = data.value.fiancial_data.find(e => e.date === date)
  if (!entry?.detailed_data?.length)
    return
  const option = pieOption(entry)
  pieTitle.value = `资产构成（${date}）`
  currentPieDate.value = date
  pieVisible.value = true
  if (pieChart) {
    pieChart.setOption(option, true)
    pieChart.resize()
  }
  else {
    // 饼图首次显示时容器才有尺寸、图表才会创建，先缓存配置
    pendingPieOption = option
  }
}

const chartDisposers: (() => void)[] = []

onMounted(() => {
  if (lineRef.value) {
    chartDisposers.push(initChartWhenReady(lineRef.value, (chart) => {
      lineChart = chart
      chart.on('click', (params) => {
        flashRow(String(params.name))
      })
      updateCharts()
    }))
  }

  if (barRef.value) {
    chartDisposers.push(initChartWhenReady(barRef.value, (chart) => {
      barChart = chart
      chart.on('click', (params) => {
        showPie(String(params.name))
      })
      updateCharts()
    }))
  }

  if (pieRef.value) {
    chartDisposers.push(initChartWhenReady(pieRef.value, (chart) => {
      pieChart = chart
      chart.on('click', () => {
        if (currentPieDate.value)
          flashRow(currentPieDate.value)
      })
      if (pendingPieOption) {
        chart.setOption(pendingPieOption, true)
        pendingPieOption = null
        chart.resize()
      }
    }))
  }

})

onUnmounted(() => {
  chartDisposers.forEach(dispose => dispose())
  chartDisposers.length = 0
})

watch(data, updateCharts, { deep: true })

watch(theme, () => {
  updateCharts()
  if (!pieVisible.value || !currentPieDate.value)
    return
  const entry = data.value.fiancial_data.find(e => e.date === currentPieDate.value)
  if (!entry?.detailed_data?.length)
    return
  const option = pieOption(entry)
  if (pieChart) {
    pieChart.setOption(option, true)
    pieChart.resize()
  }
  else {
    pendingPieOption = option
  }
})
</script>

<template>
  <section class="financial-panel">
    <div class="split">
      <div class="col">
        <div class="card">
          <div class="card-title">
            <span>净资产记录<span class="badge">{{ recordCount }} 条</span></span>
            <button v-if="!editMode" class="a-button edit-toggle" @click="enterEdit">编辑</button>
          </div>

          <div v-if="editMode" class="edit-block">
            <div class="edit-actions">
              <button class="a-button" @click="addEntry">＋ 新增记录</button>
              <span class="edit-hint">编辑中，图表将在保存后更新</span>
              <button class="a-button primary" @click="saveEdit">保存</button>
              <button class="a-button" @click="cancelEdit">取消</button>
            </div>
            <div class="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th :aria-sort="ariaSort('date')">
                      <button type="button" class="th-sort" :class="{ active: sortKey === 'date' }"
                        @click="toggleEditSort('date')">
                        日期<span class="sort-icon" :class="{ active: sortKey === 'date' }">{{ sortIcon('date') }}</span>
                      </button>
                    </th>
                    <th class="num" :aria-sort="ariaSort('net_assets')">
                      <button type="button" class="th-sort" :class="{ active: sortKey === 'net_assets' }"
                        @click="toggleEditSort('net_assets')">
                        净资产<span class="sort-icon" :class="{ active: sortKey === 'net_assets' }">{{ sortIcon('net_assets') }}</span>
                      </button>
                    </th>
                    <th>备注</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="row in visibleDraftRows" :key="row.index">
                    <tr>
                      <td><input v-model="row.entry.date" type="date" class="edit-input"
                          :class="{ 'input-error': isInvalidDate(row.entry.date) }"></td>
                      <td class="num"><input v-model="row.entry.net_assets" type="number" min="0"
                          class="edit-input edit-input-num" :class="{ 'input-error': isInvalidNum(row.entry.net_assets) }">
                      </td>
                      <td><textarea v-model="row.entry.remark" rows="1" class="edit-input edit-textarea"
                          placeholder="备注"></textarea></td>
                      <td>
                        <button class="a-button" @click="toggleEdit(row.index)">明细 {{ editExpanded.has(row.index) ? '▾' : '▸'
                        }}</button>
                        <button class="a-button" @click="removeEntry(row.index)">删除</button>
                      </td>
                    </tr>
                    <tr v-if="editExpanded.has(row.index)" class="detail-edit-row">
                      <td colspan="4">
                        <div class="inner">
                          <table class="sub-table">
                            <thead>
                              <tr>
                                <th>类型</th>
                                <th class="num">净资产</th>
                                <th>不计入</th>
                                <th>备注</th>
                                <th>操作</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="(d, j) in row.entry.detailed_data" :key="j">
                                <td><input v-model="d.type" class="edit-input" placeholder="类型"></td>
                                <td class="num"><input v-model="d.net_assets" type="number" min="0"
                                    class="edit-input edit-input-num"
                                    :class="{ 'input-error': isInvalidNum(d.net_assets) }"></td>
                                <td><input v-model="d.not_included" type="checkbox"></td>
                                <td><textarea v-model="d.remark" rows="1" class="edit-input edit-textarea"
                                    placeholder="备注"></textarea></td>
                                <td><button class="a-button" @click="removeDetail(row.entry, j)">删除</button></td>
                              </tr>
                              <tr>
                                <td colspan="5"><button class="a-button" @click="addDetail(row.entry)">＋ 新增明细</button></td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  </template>
                </tbody>
              </table>
            </div>
          </div>

          <template v-else>
            <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th :aria-sort="ariaSort('date')">
                    <button type="button" class="th-sort" :class="{ active: sortKey === 'date' }"
                      @click="toggleSort('date')">
                      日期<span class="sort-icon" :class="{ active: sortKey === 'date' }">{{ sortIcon('date') }}</span>
                    </button>
                  </th>
                  <th class="num" :aria-sort="ariaSort('net_assets')">
                    <button type="button" class="th-sort" :class="{ active: sortKey === 'net_assets' }"
                      @click="toggleSort('net_assets')">
                      净资产<span class="sort-icon" :class="{ active: sortKey === 'net_assets' }">{{ sortIcon('net_assets') }}</span>
                    </button>
                  </th>
                  <th class="num" :aria-sort="ariaSort('qoqDelta')">
                    <button type="button" class="th-sort" :class="{ active: sortKey === 'qoqDelta' }"
                      @click="toggleSort('qoqDelta')">
                      环比增长<span class="sort-icon" :class="{ active: sortKey === 'qoqDelta' }">{{ sortIcon('qoqDelta') }}</span>
                    </button>
                  </th>
                  <th class="num" :aria-sort="ariaSort('qoqRate')">
                    <button type="button" class="th-sort" :class="{ active: sortKey === 'qoqRate' }"
                      @click="toggleSort('qoqRate')">
                      环比增长率<span class="sort-icon" :class="{ active: sortKey === 'qoqRate' }">{{ sortIcon('qoqRate') }}</span>
                    </button>
                  </th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="row in visibleRows" :key="row.entry.date">
                  <tr
                    :class="{ clickable: row.entry.detailed_data?.length, 'row-highlight': flashDate === row.entry.date }"
                    @click="row.entry.detailed_data?.length && toggle(row.entry.date)">
                    <td>
                      <span v-if="row.entry.detailed_data?.length" class="chevron"
                        :class="{ open: expanded.has(row.entry.date) }">▸</span>
                      {{ row.entry.date }}
                    </td>
                    <td class="num">{{ fmtNum(row.entry.net_assets, 2) }}</td>
                    <td class="num" :class="{ neg: row.qoq && row.qoq.delta < 0 }">{{ row.qoq ? fmtNum(row.qoq.delta, 2)
                      : '—' }}</td>
                    <td class="num" :class="{ neg: row.qoq && row.qoq.delta < 0 }">{{ row.qoq ?
                      `${row.qoq.rate.toFixed(2)}%` : '—' }}</td>
                    <td class="remark">{{ row.entry.remark || '—' }}</td>
                  </tr>
                  <tr v-if="row.entry.detailed_data?.length && expanded.has(row.entry.date)" class="detail-row">
                    <td colspan="5">
                      <div class="inner">
                        <table class="sub-table">
                          <thead>
                            <tr>
                              <th>类型</th>
                              <th class="num">净资产</th>
                              <th>不计入</th>
                              <th>备注</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="d in row.entry.detailed_data" :key="d.type">
                              <td>{{ d.type }}</td>
                              <td class="num">{{ fmtNum(d.net_assets, 2) }}</td>
                              <td>{{ d.not_included ? '是' : '—' }}</td>
                              <td class="remark">{{ d.remark || '—' }}</td>
                            </tr>
                            <tr class="subtotal">
                              <td>小计</td>
                              <td class="num">{{ fmtNum(row.detailSubtotal, 2) }}</td>
                              <td colspan="2"></td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
            </div>
          </template>

          <div v-if="recordCount > RECENT_RECORD_LIMIT" class="records-footer">
            <span>{{ showAllRecords ? `已展开全部 ${recordCount} 条` : `仅显示前 ${RECENT_RECORD_LIMIT} 条，共 ${recordCount} 条` }}</span>
            <button type="button" class="records-toggle" @click="showAllRecords = !showAllRecords">
              {{ showAllRecords ? '收起' : `展开全部 ${recordCount} 条` }}
            </button>
          </div>
        </div>
      </div>
      <div class="col">
        <div class="card">
          <div class="card-title">净资产走势</div>
          <div ref="lineRef" class="chart" />
        </div>
        <div class="card">
          <div class="card-title">资产分布</div>
          <div ref="barRef" class="chart" />
        </div>
        <div v-show="pieVisible" class="card">
          <div class="card-title">{{ pieTitle }}</div>
          <div ref="pieRef" class="chart" />
        </div>
      </div>
    </div>

    <div class="tips">净资产(CNY)不包含保险、医保等无流动性的理财产品。

      同比：以上年同期为基期相比较。同比增长率＝（本期数－同期数）/同期数×100％。

      环比：与上一个相邻统计周期相比较，即第n月与第n－1月的比较。环比增长率＝（本期数－上期数）/上期数×100％。</div>
  </section>
</template>

<style lang="scss" scoped>
.financial-panel {
  .col {
    min-width: 0;
  }
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.edit-toggle {
  margin-left: auto;
}

.edit-actions {
  position: sticky;
  top: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
  flex-wrap: wrap;
}

.edit-hint {
  font-size: 12px;
  color: var(--muted);
  margin-left: auto;
}

.edit-input {
  border: 1px solid var(--input-border);
  border-radius: var(--radius-sm);
  padding: 4px 8px;
  font: inherit;
  font-size: 12.5px;
  color: var(--ink);
  background: var(--input-bg);
  width: 100%;

  &:focus {
    outline: none;
    border-color: var(--input-focus);
    box-shadow: 0 0 0 2px var(--focus-ring);
  }

  &.input-error {
    border-color: var(--negative);
    background: var(--error-bg);
  }
}

.edit-input-num {
  width: 120px;
  text-align: right;
}

.edit-textarea {
  display: block;
}

.detail-edit-row td {
  background: var(--detail-bg);
}

.th-sort {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  cursor: pointer;
  white-space: nowrap;

  &:hover {
    color: var(--ink);
  }

  &:focus-visible {
    outline: none;
    border-radius: 2px;
    box-shadow: 0 0 0 2px var(--focus-ring);
  }

  &.active {
    color: var(--ink);
  }
}

.num .th-sort {
  justify-content: flex-end;
}

.sort-icon {
  font-size: 10px;
  line-height: 1;
  color: var(--muted);
  opacity: 0.55;

  &.active {
    color: var(--primary);
    opacity: 1;
  }
}

.records-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 9px 12px;
  border-top: 1px solid var(--line);
  background: var(--surface-alt);
  color: var(--muted);
  font-size: 12px;
}

.records-toggle {
  appearance: none;
  border: none;
  background: transparent;
  padding: 0;
  color: var(--primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border-radius: 2px;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--focus-ring);
  }
}
</style>
