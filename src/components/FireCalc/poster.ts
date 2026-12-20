import type { IFinancialData, ILongTermItem } from './types'
import {
  calcFIRE,
  fmtDate,
  fmtElapsed,
  fmtNum,
  fmtYearsMonths,
  mergePlanSettings,
  monthKey,
  mkDate,
  parseDate,
  simulate,
  simulateLifecycle,
} from './utils'

const FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Helvetica Neue", Arial, sans-serif'

function font(size: number, weight = 400): string {
  return `${weight} ${size}px ${FONT}`
}

const COLORS = {
  bgTop: '#0A1222',
  bgBottom: '#0D1729',
  card: 'rgba(255,255,255,0.045)',
  cardSoft: 'rgba(255,255,255,0.032)',
  cardBorder: 'rgba(255,255,255,0.085)',
  text: '#F8FAFC',
  text2: '#CBD5E1',
  muted: '#7C8BA1',
  line: 'rgba(255,255,255,0.07)',
  accent: '#34D399',
  accent2: '#38BDF8',
  positive: '#34D399',
  negative: '#FB7185',
  palette: ['#34D399', '#38BDF8', '#818CF8', '#FBBF24', '#FB7185', '#A78BFA', '#2DD4BF', '#F472B6'],
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatDateTime(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function fileStamp(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.arcTo(x + w, y, x + w, y + radius, radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius)
  ctx.lineTo(x + radius, y + h)
  ctx.arcTo(x, y + h, x, y + h - radius, radius)
  ctx.lineTo(x, y + radius)
  ctx.arcTo(x, y, x + radius, y, radius)
  ctx.closePath()
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW)
    return text
  let s = text
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW)
    s = s.slice(0, -1)
  return `${s}…`
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 2): string[] {
  if (!text)
    return []
  const lines: string[] = []
  let cur = ''
  for (const ch of text) {
    const next = cur + ch
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur)
      cur = ch
      if (lines.length === maxLines)
        break
    }
    else {
      cur = next
    }
  }
  if (lines.length < maxLines && cur)
    lines.push(cur)
  if (lines.length === maxLines) {
    const joined = lines.join('')
    if (joined.length < text.length) {
      let last = lines[maxLines - 1]
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW)
        last = last.slice(0, -1)
      lines[maxLines - 1] = `${last}…`
    }
  }
  return lines
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  weight: number,
  color: string,
  align: CanvasTextAlign = 'left',
  baseline: CanvasTextBaseline = 'alphabetic',
) {
  ctx.font = font(size, weight)
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = baseline
  ctx.fillText(text, x, y)
}

function drawCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius = 14, fill: string | CanvasGradient = COLORS.card) {
  rr(ctx, x, y, w, h, radius)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = COLORS.cardBorder
  ctx.lineWidth = 1
  ctx.stroke()
}

function drawCardTitle(ctx: CanvasRenderingContext2D, x: number, y: number, title: string, right?: string) {
  ctx.textBaseline = 'alphabetic'
  // 小竖条点缀
  rr(ctx, x, y - 10, 3, 11, 1.5)
  ctx.fillStyle = COLORS.accent
  ctx.fill()
  drawText(ctx, title, x + 9, y, 11.5, 600, COLORS.text)
  if (right)
    drawText(ctx, right, x + 303, y, 9, 400, COLORS.muted, 'right')
}

function formatWan(v: number): string {
  const abs = Math.abs(v)
  if (abs >= 100_000_000)
    return `${(v / 100_000_000).toFixed(1)}亿`
  if (abs >= 10_000)
    return `${(v / 10_000).toFixed(abs >= 1_000_000 ? 0 : 1)}万`
  return fmtNum(v, 0)
}

interface IMetric {
  label: string
  value: string
  sub?: string
}

interface IRecordRow {
  date: string
  net_assets: number
  delta: number | null
  rate: number | null
}

interface IAllocationRow {
  name: string
  value: number
  pct: number
}

interface IItemRow {
  item: ILongTermItem
  elapsed: string | null
}

export interface IPosterOptions {
  assets: boolean
  fire: boolean
  items: boolean
}

export const DEFAULT_POSTER_OPTIONS: IPosterOptions = {
  assets: true,
  fire: true,
  items: true,
}

export function renderPoster(data: IFinancialData, now = new Date(), options: IPosterOptions = DEFAULT_POSTER_OPTIONS): { canvas: HTMLCanvasElement, filename: string } {
  const entries = [...(data.fiancial_data ?? [])]
    .filter(e => e && typeof e.date === 'string' && e.date.trim() !== '')
    .sort((a, b) => a.date.localeCompare(b.date))

  const plan = mergePlanSettings(data.plan)
  const hasFin = entries.length > 0
  const last = hasFin ? entries[entries.length - 1] : null
  const prev = entries.length > 1 ? entries[entries.length - 2] : null
  const lastVal = last ? Number(last.net_assets) || 0 : 0
  const lastDate = last ? last.date : ''
  const baseMK = monthKey(parseDate(lastDate || `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-01`))

  const monthlySave = Number(plan.save) || 0
  const ret = Number(plan.ret) || 0
  const years = Number(plan.years) || 20
  const expense = Number(plan.expense) || 0
  const swr = Number(plan.swr) || 4
  const infl = Number(plan.infl) || 0
  const age = Number(plan.age) || null
  const horizon = Math.max(1, Math.round(years * 12))

  const fire = calcFIRE(expense, swr, monthlySave, ret, lastVal)
  const fireHorizon = Math.min(600, Math.max(horizon, fire.months > 0 ? fire.months + 24 : horizon))
  const lifecycle = (expense > 0 && fire.months > 0)
    ? simulateLifecycle(lastVal, monthlySave, ret, expense, infl, fire.months, fireHorizon)
    : simulate(lastVal, monthlySave, ret, fireHorizon)

  // FIRE 关键指标（与 FIRE 规划页保持一致）
  const metrics: IMetric[] = []
  metrics.push({
    label: 'FIRE 目标金额',
    value: expense > 0 ? `¥ ${fmtNum(fire.target, 0)}` : '—',
    sub: expense > 0 ? `年支出 ${fmtNum(expense, 0)} ÷ SWR ${swr}%` : '未填写年支出',
  })
  if (expense > 0) {
    if (fire.months > 0) {
      metrics.push({
        label: '预计 FI 日期',
        value: fmtDate(mkDate(baseMK + fire.months)),
        sub: `距 FI 还有 ${fmtYearsMonths(fire.months)}`,
      })
      const fiAge = age ? `${age + Math.floor(fire.months / 12)} 岁` : '—'
      metrics.push({
        label: 'FI 时年龄',
        value: fiAge,
        sub: age ? `当前 ${age} 岁` : '未填写当前年龄',
      })
      metrics.push({
        label: '年提现金额',
        value: `¥ ${fmtNum(expense, 0)}`,
        sub: `每月 ${fmtNum(expense / 12, 0)}，通胀 ${infl}%`,
      })
      const endVal = lifecycle[fireHorizon - 1]
      const fiVal = lifecycle[fire.months - 1]
      const trendText = endVal >= fiVal
        ? '可持续增长'
        : endVal >= fire.target * 0.9
          ? '小幅下降'
          : '明显下降'
      metrics.push({
        label: 'FI 后趋势',
        value: trendText,
        sub: `期末资产 ¥${fmtNum(endVal, 0)}`,
      })
    }
    else {
      metrics.push({
        label: '预计 FI 日期',
        value: '50 年内未达成',
        sub: '提高月储蓄或降低年支出',
      })
    }
  }

  // 里程碑
  const neut = simulate(lastVal, monthlySave, ret, horizon)
  const fDates: string[] = []
  for (let i = 1; i <= horizon; i++)
    fDates.push(fmtDate(mkDate(baseMK + i)))
  const milestones = [
    { label: '150 万', val: 1_500_000 },
    { label: '200 万', val: 2_000_000 },
    { label: '300 万', val: 3_000_000 },
  ].map((t) => {
    const idx = neut.findIndex(v => v >= t.val)
    return { label: t.label, date: idx >= 0 ? fDates[idx] : '—' }
  })

  // 近期记录（最新 12 条，倒序）
  const recordRows: IRecordRow[] = entries.map((e, i) => {
    const p = i > 0 ? entries[i - 1] : null
    const delta = p ? (Number(e.net_assets) || 0) - (Number(p.net_assets) || 0) : null
    const rate = p && Number(p.net_assets) ? (delta! / Number(p.net_assets)) * 100 : null
    return { date: e.date, net_assets: Number(e.net_assets) || 0, delta, rate }
  }).slice(-12).reverse()

  // 最新资产分布（不计入的明细排除）
  const allocMap = new Map<string, number>()
  for (const d of last?.detailed_data ?? []) {
    if (d.not_included)
      continue
    const val = Number(d.net_assets) || 0
    if (!val)
      continue
    const name = (d.type || '未分类').trim() || '未分类'
    allocMap.set(name, (allocMap.get(name) ?? 0) + val)
  }
  const allocTotal = [...allocMap.values()].reduce((s, v) => s + v, 0)
  const allocations: IAllocationRow[] = [...allocMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, value]) => ({ name, value, pct: allocTotal ? (value / allocTotal) * 100 : 0 }))

  const planParams = [
    { label: '月储蓄', value: `¥ ${fmtNum(monthlySave, 0)}` },
    { label: '年化收益率', value: `${ret}%` },
    { label: '预测年限', value: `${years} 年` },
    { label: '年支出', value: `¥ ${fmtNum(expense, 0)}` },
    { label: '安全提现率 SWR', value: `${swr}%` },
    { label: '年通胀率', value: `${infl}%` },
    { label: '当前年龄', value: age ? `${age} 岁` : '—' },
  ]

  const items: IItemRow[] = (data.items_of_long_term_use ?? [])
    .filter(item => !item.hidden)
    .map(item => ({
      item,
      elapsed: fmtElapsed(item.date),
    }))
  const itemRows = items

  // 环比（用于首屏徽章）
  const lastDelta = last && prev ? lastVal - (Number(prev.net_assets) || 0) : null
  const lastRate = last && prev && Number(prev.net_assets)
    ? (lastDelta! / Number(prev.net_assets)) * 100
    : null

  // 画布与布局（375px 逻辑宽度，2x 导出，移动端长图）
  const W = 375
  const PAD = 20
  const CW = W - PAD * 2
  const CARD_PAD = 16
  const CI = CW - CARD_PAD * 2
  const GAP = 11
  const maxCanvasSide = 8192

  const showAssets = options.assets
  const showFire = options.fire
  const showItems = options.items

  const headerH = 104
  const heroH = 124
  const kpiRows = Math.max(1, Math.ceil(metrics.length / 2))
  const kpiCellH = 78
  const kpiH = 56 + kpiRows * kpiCellH + (kpiRows - 1) * 10
  const chartH = 56 + 112
  const recordsH = 56 + (recordRows.length ? 18 + recordRows.length * 26 : 40)
  const allocH = allocations.length ? 56 + allocations.length * 30 : 0
  const planRows = Math.ceil(planParams.length / 2)
  const planH = 56 + planRows * 38 + (planRows - 1) * 6
  const milestonesH = 56 + 3 * 28
  const itemsH = showItems
    ? (items.length ? 56 + 18 + itemRows.length * 24 : 56 + 40)
    : 0
  const footerH = 64

  let cy = headerH
  let heroY = 0
  let kpiY = 0
  let chartY = 0
  let recordsY = 0
  let allocY = 0
  let planY = 0
  let milestonesY = 0
  let itemsY = 0

  if (showAssets) {
    heroY = cy
    cy += heroH + GAP
    chartY = cy
    cy += chartH + GAP
    recordsY = cy
    cy += recordsH + GAP
    if (allocH) {
      allocY = cy
      cy += allocH + GAP
    }
  }
  if (showFire) {
    kpiY = cy
    cy += kpiH + GAP
    planY = cy
    cy += planH + GAP
    milestonesY = cy
    cy += milestonesH + GAP
  }
  if (itemsH) {
    itemsY = cy
    cy += itemsH + GAP
  }
  const footerY = cy
  const totalH = footerY + footerH

  const SCALE = Math.min(2, maxCanvasSide / totalH)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * SCALE)
  canvas.height = Math.round(totalH * SCALE)
  const ctx = canvas.getContext('2d')
  if (!ctx)
    throw new Error('无法创建海报画布')
  ctx.scale(SCALE, SCALE)

  // 背景
  const bg = ctx.createLinearGradient(0, 0, 0, totalH)
  bg.addColorStop(0, COLORS.bgTop)
  bg.addColorStop(0.55, '#0B1526')
  bg.addColorStop(1, COLORS.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, totalH)

  const glow1 = ctx.createRadialGradient(W - 10, 20, 0, W - 10, 20, 240)
  glow1.addColorStop(0, 'rgba(52,211,153,0.20)')
  glow1.addColorStop(1, 'rgba(52,211,153,0)')
  ctx.fillStyle = glow1
  ctx.fillRect(0, 0, W, 340)
  const glow2 = ctx.createRadialGradient(0, 330, 0, 0, 330, 220)
  glow2.addColorStop(0, 'rgba(56,189,248,0.14)')
  glow2.addColorStop(1, 'rgba(56,189,248,0)')
  ctx.fillStyle = glow2
  ctx.fillRect(0, 100, W, 420)

  // 顶部品牌与标题
  const markGrad = ctx.createLinearGradient(PAD, 24, PAD + 22, 46)
  markGrad.addColorStop(0, COLORS.accent)
  markGrad.addColorStop(1, COLORS.accent2)
  rr(ctx, PAD, 24, 22, 22, 6)
  ctx.fillStyle = markGrad
  ctx.fill()
  drawText(ctx, 'F', PAD + 11, 39.5, 13, 700, '#04121F', 'center')
  drawText(ctx, 'FIRE Calculator', PAD + 30, 39.5, 11, 600, COLORS.text2)
  drawText(ctx, '个人财务与 FIRE 规划报告', PAD, 76, 19, 700, COLORS.text)
  drawText(ctx, `导出时间  ${formatDateTime(now)}`, PAD, 97, 10, 400, COLORS.muted)

  // Hero 卡片
  if (showAssets) {
    const x = PAD
    const y = heroY
    const grad = ctx.createLinearGradient(x, y, x + CW, y + heroH)
    grad.addColorStop(0, 'rgba(52,211,153,0.16)')
    grad.addColorStop(1, 'rgba(56,189,248,0.08)')
    drawCard(ctx, x, y, CW, heroH, 16, grad)
    rr(ctx, x, y, CW, heroH, 16)
    ctx.strokeStyle = 'rgba(52,211,153,0.28)'
    ctx.lineWidth = 1
    ctx.stroke()

    drawText(ctx, '当前净资产', x + CARD_PAD, y + 28, 10.5, 500, COLORS.text2)
    if (hasFin)
      drawText(ctx, `¥ ${fmtNum(lastVal, 0)}`, x + CARD_PAD, y + 68, 29, 700, COLORS.text)
    else
      drawText(ctx, '暂无记录', x + CARD_PAD, y + 66, 22, 700, COLORS.text2)

    drawText(ctx, hasFin ? `截至 ${lastDate}` : '请先添加净资产记录', x + CARD_PAD, y + 98, 9.5, 400, COLORS.muted)

    if (hasFin && lastDelta != null) {
      const up = lastDelta >= 0
      const rateText = lastRate != null ? ` (${lastRate >= 0 ? '+' : ''}${lastRate.toFixed(2)}%)` : ''
      const badge = `环比 ${up ? '+' : ''}${fmtNum(lastDelta, 0)}${rateText}`
      ctx.font = font(9.5, 600)
      const bw = ctx.measureText(badge).width + 18
      const bx = x + CW - CARD_PAD - bw
      const by = y + 82
      rr(ctx, bx, by, bw, 20, 10)
      ctx.fillStyle = up ? 'rgba(52,211,153,0.16)' : 'rgba(251,113,133,0.16)'
      ctx.fill()
      drawText(ctx, badge, bx + bw / 2, by + 13.5, 9.5, 600, up ? COLORS.positive : COLORS.negative, 'center')
    }
    else if (hasFin) {
      const badge = '首条记录'
      ctx.font = font(9.5, 500)
      const bw = ctx.measureText(badge).width + 18
      const bx = x + CW - CARD_PAD - bw
      const by = y + 82
      rr(ctx, bx, by, bw, 20, 10)
      ctx.fillStyle = 'rgba(255,255,255,0.07)'
      ctx.fill()
      drawText(ctx, badge, bx + bw / 2, by + 13.5, 9.5, 500, COLORS.text2, 'center')
    }
  }

  // 关键指标
  if (showFire) {
    drawCard(ctx, PAD, kpiY, CW, kpiH)
    drawCardTitle(ctx, PAD + CARD_PAD, kpiY + 25, 'FIRE 关键指标')
    const cellW = (CI - 10) / 2
    metrics.forEach((m, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const cx = PAD + CARD_PAD + col * (cellW + 10)
      const cyCell = kpiY + 46 + row * (kpiCellH + 10)
      rr(ctx, cx, cyCell, cellW, kpiCellH, 10)
      ctx.fillStyle = COLORS.cardSoft
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'
      ctx.lineWidth = 1
      ctx.stroke()

      drawText(ctx, m.label, cx + 11, cyCell + 19, 9, 500, COLORS.muted)
      ctx.font = font(14, 700)
      drawText(ctx, ellipsize(ctx, m.value, cellW - 22), cx + 11, cyCell + 43, 14, 700, COLORS.text)
      if (m.sub) {
        ctx.font = font(8.5, 400)
        const lines = wrapLines(ctx, m.sub, cellW - 22, 2)
        lines.forEach((line, li) => {
          drawText(ctx, line, cx + 11, cyCell + 57 + li * 11, 8.5, 400, COLORS.muted)
        })
      }
    })
  }

  // 净资产走势
  if (showAssets) {
    drawCard(ctx, PAD, chartY, CW, chartH)
    drawCardTitle(ctx, PAD + CARD_PAD, chartY + 25, '净资产走势', hasFin ? `近 ${entries.length} 条` : '')
    const cx = PAD + CARD_PAD
    const cyc = chartY + 46
    if (!hasFin) {
      drawText(ctx, '暂无净资产记录', cx + CI / 2, cyc + 56, 10.5, 400, COLORS.muted, 'center')
    }
    else {
      const areaX = cx + 44
      const areaW = CI - 44
      const top = cyc + 6
      const bottom = cyc + 86
      const vals = entries.map(e => Number(e.net_assets) || 0)
      let min = Math.min(...vals)
      let max = Math.max(...vals)
      if (min === max) {
        min -= Math.abs(min || 1) * 0.05
        max += Math.abs(max || 1) * 0.05
      }
      else {
        const range = max - min
        min -= range * 0.08
        max += range * 0.08
      }
      const yOf = (v: number) => top + ((max - v) / (max - min)) * (bottom - top)

      // 网格线与刻度
      for (let i = 0; i <= 2; i++) {
        const gy = top + (i / 2) * (bottom - top)
        ctx.beginPath()
        ctx.moveTo(areaX, gy)
        ctx.lineTo(areaX + areaW, gy)
        ctx.strokeStyle = i === 2 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.07)'
        ctx.lineWidth = 1
        ctx.stroke()
        const tickVal = max - (i / 2) * (max - min)
        drawText(ctx, formatWan(tickVal), areaX - 6, gy + 3, 8, 400, COLORS.muted, 'right')
      }

      const n = vals.length
      const xOf = (i: number) => n === 1 ? areaX + areaW / 2 : areaX + (i / (n - 1)) * areaW
      const pts = vals.map((v, i) => ({ x: xOf(i), y: yOf(v) }))

      if (n > 1) {
        // 面积
        const areaGrad = ctx.createLinearGradient(0, top, 0, bottom)
        areaGrad.addColorStop(0, 'rgba(52,211,153,0.30)')
        areaGrad.addColorStop(1, 'rgba(52,211,153,0.01)')
        ctx.beginPath()
        ctx.moveTo(pts[0].x, bottom)
        pts.forEach(p => ctx.lineTo(p.x, p.y))
        ctx.lineTo(pts[pts.length - 1].x, bottom)
        ctx.closePath()
        ctx.fillStyle = areaGrad
        ctx.fill()

        // 折线
        const lineGrad = ctx.createLinearGradient(areaX, 0, areaX + areaW, 0)
        lineGrad.addColorStop(0, COLORS.accent2)
        lineGrad.addColorStop(1, COLORS.accent)
        ctx.beginPath()
        pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y))
        ctx.strokeStyle = lineGrad
        ctx.lineWidth = 2
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.stroke()
      }

      // 末端点
      const lastPt = pts[pts.length - 1]
      ctx.beginPath()
      ctx.arc(lastPt.x, lastPt.y, 5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(52,211,153,0.22)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(lastPt.x, lastPt.y, 2.6, 0, Math.PI * 2)
      ctx.fillStyle = COLORS.accent
      ctx.fill()

      // 起止日期
      drawText(ctx, entries[0].date, areaX, cyc + 104, 8, 400, COLORS.muted)
      if (n > 1)
        drawText(ctx, entries[n - 1].date, areaX + areaW, cyc + 104, 8, 400, COLORS.muted, 'right')
    }
  }

  // 近期记录
  if (showAssets) {
    drawCard(ctx, PAD, recordsY, CW, recordsH)
    drawCardTitle(ctx, PAD + CARD_PAD, recordsY + 25, '近期净资产记录', `${entries.length} 条`)
    const x = PAD + CARD_PAD
    const contentY = recordsY + 44
    if (!recordRows.length) {
      drawText(ctx, '暂无净资产记录', x + CI / 2, contentY + 20, 10.5, 400, COLORS.muted, 'center')
    }
    else {
      drawText(ctx, '日期', x, contentY + 10, 8.5, 500, COLORS.muted)
      drawText(ctx, '净资产', x + CI - 72, contentY + 10, 8.5, 500, COLORS.muted, 'right')
      drawText(ctx, '环比', x + CI, contentY + 10, 8.5, 500, COLORS.muted, 'right')
      const rowsTop = contentY + 18
      recordRows.forEach((r, i) => {
        const rowY = rowsTop + i * 26
        if (i > 0) {
          ctx.beginPath()
          ctx.moveTo(x, rowY)
          ctx.lineTo(x + CI, rowY)
          ctx.strokeStyle = COLORS.line
          ctx.lineWidth = 1
          ctx.stroke()
        }
        const baseline = rowY + 17
        drawText(ctx, r.date, x, baseline, 9.5, 400, COLORS.text2)
        drawText(ctx, fmtNum(r.net_assets, 0), x + CI - 72, baseline, 10, 600, COLORS.text, 'right')
        if (r.rate != null) {
          const up = r.rate >= 0
          drawText(ctx, `${up ? '+' : ''}${r.rate.toFixed(2)}%`, x + CI, baseline, 9.5, 500, up ? COLORS.positive : COLORS.negative, 'right')
        }
        else {
          drawText(ctx, '—', x + CI, baseline, 9.5, 400, COLORS.muted, 'right')
        }
      })
    }
  }

  // 最新资产分布
  if (showAssets && allocH) {
    drawCard(ctx, PAD, allocY, CW, allocH)
    drawCardTitle(ctx, PAD + CARD_PAD, allocY + 25, '最新资产分布', lastDate)
    const x = PAD + CARD_PAD
    const contentY = allocY + 44
    allocations.forEach((a, i) => {
      const rowY = contentY + i * 30
      const color = COLORS.palette[i % COLORS.palette.length]
      ctx.font = font(10, 500)
      drawText(ctx, ellipsize(ctx, a.name, CI - 150), x, rowY + 13, 10, 500, COLORS.text2)
      drawText(ctx, `¥${fmtNum(a.value, 0)} · ${a.pct.toFixed(1)}%`, x + CI, rowY + 13, 9, 500, COLORS.text, 'right')
      rr(ctx, x, rowY + 20, CI, 4, 2)
      ctx.fillStyle = 'rgba(255,255,255,0.07)'
      ctx.fill()
      const bw = Math.max(2, CI * Math.min(100, a.pct) / 100)
      rr(ctx, x, rowY + 20, bw, 4, 2)
      ctx.fillStyle = color
      ctx.fill()
    })
  }

  // 规划参数
  if (showFire) {
    drawCard(ctx, PAD, planY, CW, planH)
    drawCardTitle(ctx, PAD + CARD_PAD, planY + 25, 'FIRE 规划参数', '随数据保存')
    const x = PAD + CARD_PAD
    const cellW = (CI - 10) / 2
    planParams.forEach((p, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const cx = x + col * (cellW + 10)
      const cyc = planY + 44 + row * (38 + 6)
      rr(ctx, cx, cyc, cellW, 38, 9)
      ctx.fillStyle = COLORS.cardSoft
      ctx.fill()
      drawText(ctx, p.label, cx + 10, cyc + 14, 8.5, 400, COLORS.muted)
      ctx.font = font(11, 600)
      drawText(ctx, ellipsize(ctx, p.value, cellW - 20), cx + 10, cyc + 29, 11, 600, COLORS.text)
    })
  }

  // 里程碑
  if (showFire) {
    drawCard(ctx, PAD, milestonesY, CW, milestonesH)
    drawCardTitle(ctx, PAD + CARD_PAD, milestonesY + 25, '里程碑到达时间', '中性情景')
    const x = PAD + CARD_PAD
    const contentY = milestonesY + 44
    milestones.forEach((m, i) => {
      const rowY = contentY + i * 28
      if (i > 0) {
        ctx.beginPath()
        ctx.moveTo(x, rowY)
        ctx.lineTo(x + CI, rowY)
        ctx.strokeStyle = COLORS.line
        ctx.lineWidth = 1
        ctx.stroke()
      }
      const baseline = rowY + 18
      drawText(ctx, m.label, x, baseline, 10.5, 500, COLORS.text2)
      drawText(ctx, m.date, x + CI, baseline, 10.5, 600, m.date === '—' ? COLORS.muted : COLORS.text, 'right')
    })
  }

  // 物品清单
  if (itemsH) {
    drawCard(ctx, PAD, itemsY, CW, itemsH)
    drawCardTitle(ctx, PAD + CARD_PAD, itemsY + 25, '物品清单', `${items.length} 件`)
    const x = PAD + CARD_PAD
    const contentY = itemsY + 44
    if (!items.length) {
      drawText(ctx, '暂无物品记录', x + CI / 2, contentY + 20, 10.5, 400, COLORS.muted, 'center')
    }
    else {
      drawText(ctx, '名称', x, contentY + 10, 8.5, 500, COLORS.muted)
      drawText(ctx, '购入日期', x + CI - 78, contentY + 10, 8.5, 500, COLORS.muted, 'right')
      drawText(ctx, '距今', x + CI, contentY + 10, 8.5, 500, COLORS.muted, 'right')
      const rowsTop = contentY + 18
      itemRows.forEach(({ item, elapsed }, i) => {
        const rowY = rowsTop + i * 24
        if (i > 0) {
          ctx.beginPath()
          ctx.moveTo(x, rowY)
          ctx.lineTo(x + CI, rowY)
          ctx.strokeStyle = COLORS.line
          ctx.lineWidth = 1
          ctx.stroke()
        }
        const baseline = rowY + 16
        ctx.font = font(9.5, 500)
        drawText(ctx, ellipsize(ctx, item.name || '—', CI - 160), x, baseline, 9.5, 500, COLORS.text2)
        drawText(ctx, item.date || '—', x + CI - 78, baseline, 9, 400, COLORS.muted, 'right')
        drawText(ctx, elapsed || '—', x + CI, baseline, 9, 500, COLORS.text2, 'right')
      })
    }
  }

  // 页脚
  {
    const x = PAD
    ctx.beginPath()
    ctx.moveTo(x, footerY + 6)
    ctx.lineTo(x + CW, footerY + 6)
    ctx.strokeStyle = COLORS.line
    ctx.lineWidth = 1
    ctx.stroke()
    drawText(ctx, '本报告由 FIRE Calculator 生成', W / 2, footerY + 28, 9.5, 500, COLORS.text2, 'center')
    drawText(ctx, '数据仅供参考，不构成投资建议', W / 2, footerY + 44, 8.5, 400, COLORS.muted, 'center')
    drawText(ctx, 'canwdev.github.io/fire-calc', W / 2, footerY + 60, 8.5, 500, COLORS.accent, 'center')
  }

  return { canvas, filename: `fire-calc-poster-${fileStamp(now)}.webp` }
}
