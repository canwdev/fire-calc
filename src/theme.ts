import { computed, ref, watch } from 'vue'

export type ThemeId = 'crimson' | 'editorial' | 'saas' | 'aurora'

export interface IThemeTokens {
  // 基础界面
  bg: string
  surface: string
  surfaceAlt: string
  surfaceHover: string
  surfaceHeader: string
  ink: string
  ink2: string
  muted: string
  line: string
  lineStrong: string
  lineSubtle: string
  primary: string
  primaryHover: string
  primarySoft: string
  onPrimary: string
  positive: string
  negative: string
  warning: string
  warningBg: string
  warningBorder: string
  successBg: string
  successBorder: string
  successText: string
  errorBg: string
  errorBorder: string
  errorText: string
  infoBg: string
  infoBorder: string
  infoText: string
  focusRing: string
  overlay: string
  shadowCard: string
  shadowPop: string
  radiusCard: string
  radiusControl: string
  radiusSm: string
  cardTitleBg: string
  cardTitleColor: string
  cardTitleBorder: string
  cardTitleSize: string
  cardTitleWeight: string
  cardTitleSpacing: string
  tableHeaderBg: string
  tableHeaderColor: string
  tableHeaderBorder: string
  tableBorder: string
  tableHover: string
  tableStripe: string
  detailBg: string
  subtableHeadBg: string
  inputBg: string
  inputBorder: string
  inputFocus: string
  highlightBg: string
  tabActiveColor: string
  tabActiveBorder: string
  fontSans: string
  fontMono: string
}

export interface IChartTokens {
  axis: string
  split: string
  text: string
  legend: string
  tooltipBg: string
  tooltipBorder: string
  tooltipText: string
  history: string
  trend: string
  conservative: string
  neutral: string
  aggressive: string
  target: string
  targetLabel: string
  accumulation: string
  withdrawal: string
  area: string
  palette: string[]
}

export interface ITheme {
  id: ThemeId
  name: string
  shortLabel: string
  description: string
  isDark: boolean
  /** 主题切换按钮上的预览色块 */
  swatch: [string, string]
  tokens: IThemeTokens
  /** 仅深色主题覆盖 ECharts 配色，浅色主题保持原图表配色 */
  chart?: IChartTokens
}

const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif'
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'

const THEME_LIST: ITheme[] = [
  {
    id: 'crimson',
    name: '丹霞鎏金',
    shortLabel: '丹霞',
    description: '暖白宣纸底、朱砂红与流金点缀，炽烈而克制的高级质感',
    isDark: false,
    swatch: ['#b01f24', '#fbf3ec'],
    tokens: {
      bg: '#f7f1ea',
      surface: '#fffdf9',
      surfaceAlt: '#fbf6f0',
      surfaceHover: '#f5e9e1',
      surfaceHeader: '#fdf8f2',
      ink: '#2b1512',
      ink2: '#5a332c',
      muted: '#8b6a61',
      line: '#ead9d0',
      lineStrong: '#d2ada1',
      lineSubtle: '#f4eae3',
      primary: '#b01f24',
      primaryHover: '#8d161b',
      primarySoft: '#fbe6e3',
      onPrimary: '#ffffff',
      positive: '#2f6b52',
      negative: '#a01b21',
      warning: '#a35a12',
      warningBg: '#fdf3df',
      warningBorder: '#ecd2a2',
      successBg: '#eef5ef',
      successBorder: '#b9d5c2',
      successText: '#2a5d47',
      errorBg: '#fbe8e6',
      errorBorder: '#e8b8b3',
      errorText: '#8f181d',
      infoBg: '#f5efe9',
      infoBorder: '#d9c7b8',
      infoText: '#6d4a34',
      focusRing: 'rgba(176, 31, 36, 0.22)',
      overlay: 'rgba(43, 21, 18, 0.48)',
      shadowCard: '0 1px 2px rgba(74, 32, 22, 0.05), 0 8px 22px rgba(74, 32, 22, 0.07)',
      shadowPop: '0 22px 52px rgba(43, 21, 18, 0.24)',
      radiusCard: '11px',
      radiusControl: '8px',
      radiusSm: '6px',
      cardTitleBg: 'linear-gradient(90deg, #fbece3, #fffaf4)',
      cardTitleColor: '#7a2a22',
      cardTitleBorder: '#e9d3c8',
      cardTitleSize: '12px',
      cardTitleWeight: '700',
      cardTitleSpacing: '0.07em',
      tableHeaderBg: '#f9f0e9',
      tableHeaderColor: '#7a3a2f',
      tableHeaderBorder: '#d8b8ac',
      tableBorder: '#f1e4dc',
      tableHover: '#fdf7f2',
      tableStripe: 'transparent',
      detailBg: '#fbf5ef',
      subtableHeadBg: '#f4e7df',
      inputBg: '#fffdf9',
      inputBorder: '#d6bdb1',
      inputFocus: '#b01f24',
      highlightBg: '#f9e3b3',
      tabActiveColor: '#b01f24',
      tabActiveBorder: '#b01f24',
      fontSans: FONT_SANS,
      fontMono: FONT_MONO,
    },
  },
  {
    id: 'editorial',
    name: '报刊印刷',
    shortLabel: '报刊',
    description: '黑白印刷、朱红点睛，强对比与编辑排版感',
    isDark: false,
    swatch: ['#141414', '#b3261e'],
    tokens: {
      bg: '#f4f1ea',
      surface: '#fffdf9',
      surfaceAlt: '#f6f3ec',
      surfaceHover: '#efebe2',
      surfaceHeader: '#faf7f1',
      ink: '#141414',
      ink2: '#3a3632',
      muted: '#6b635a',
      line: '#d9d3c8',
      lineStrong: '#1f1f1f',
      lineSubtle: '#e9e4da',
      primary: '#b3261e',
      primaryHover: '#8f1d17',
      primarySoft: '#f6e4e1',
      onPrimary: '#ffffff',
      positive: '#1f5f4a',
      negative: '#b3261e',
      warning: '#8a4b0f',
      warningBg: '#fbf0d9',
      warningBorder: '#e2c48d',
      successBg: '#e9f3ee',
      successBorder: '#b7d6c7',
      successText: '#1f5f4a',
      errorBg: '#f8e7e4',
      errorBorder: '#e3b4ae',
      errorText: '#8f1d17',
      infoBg: '#eef1f5',
      infoBorder: '#c6ced8',
      infoText: '#334155',
      focusRing: 'rgba(179, 38, 30, 0.25)',
      overlay: 'rgba(20, 18, 14, 0.50)',
      shadowCard: 'none',
      shadowPop: '0 20px 50px rgba(20, 17, 12, 0.28)',
      radiusCard: '2px',
      radiusControl: '2px',
      radiusSm: '2px',
      cardTitleBg: '#fffdf9',
      cardTitleColor: '#141414',
      cardTitleBorder: '#141414',
      cardTitleSize: '12px',
      cardTitleWeight: '700',
      cardTitleSpacing: '0.08em',
      tableHeaderBg: '#faf7f1',
      tableHeaderColor: '#141414',
      tableHeaderBorder: '#141414',
      tableBorder: '#e9e4da',
      tableHover: '#f7f4ed',
      tableStripe: '#faf8f3',
      detailBg: '#f9f6f0',
      subtableHeadBg: '#efebe2',
      inputBg: '#fffdf9',
      inputBorder: '#b8b0a3',
      inputFocus: '#141414',
      highlightBg: '#f9e3a8',
      tabActiveColor: '#141414',
      tabActiveBorder: '#141414',
      fontSans: FONT_SANS,
      fontMono: FONT_MONO,
    },
  },
  {
    id: 'saas',
    name: '现代 SaaS',
    shortLabel: '现代',
    description: '靛蓝主色、圆润卡片与分段标签，产品化亲和风格',
    isDark: false,
    swatch: ['#4f46e5', '#f1f4fb'],
    tokens: {
      bg: '#f1f4fb',
      surface: '#ffffff',
      surfaceAlt: '#f7f9fe',
      surfaceHover: '#eef3fc',
      surfaceHeader: '#fbfcff',
      ink: '#111827',
      ink2: '#374151',
      muted: '#64748b',
      line: '#dfe5f0',
      lineStrong: '#c1cce0',
      lineSubtle: '#eef2f8',
      primary: '#4f46e5',
      primaryHover: '#4338ca',
      primarySoft: '#eef0ff',
      onPrimary: '#ffffff',
      positive: '#0d9488',
      negative: '#dc2626',
      warning: '#d97706',
      warningBg: '#fff7e8',
      warningBorder: '#f4d7a2',
      successBg: '#e6f8f5',
      successBorder: '#a6e3d9',
      successText: '#0f766e',
      errorBg: '#fef0f1',
      errorBorder: '#f5c1c7',
      errorText: '#b91c1c',
      infoBg: '#eef0ff',
      infoBorder: '#cbd0ff',
      infoText: '#4338ca',
      focusRing: 'rgba(79, 70, 229, 0.28)',
      overlay: 'rgba(17, 24, 39, 0.45)',
      shadowCard: '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(15, 23, 42, 0.06)',
      shadowPop: '0 24px 56px rgba(15, 23, 42, 0.22)',
      radiusCard: '14px',
      radiusControl: '10px',
      radiusSm: '7px',
      cardTitleBg: 'transparent',
      cardTitleColor: '#111827',
      cardTitleBorder: '#e9eef7',
      cardTitleSize: '14px',
      cardTitleWeight: '600',
      cardTitleSpacing: '0',
      tableHeaderBg: '#f7f9fe',
      tableHeaderColor: '#64748b',
      tableHeaderBorder: '#dfe5f0',
      tableBorder: '#eef2f8',
      tableHover: '#f7f9fe',
      tableStripe: 'transparent',
      detailBg: '#f7f9fe',
      subtableHeadBg: '#eaeefb',
      inputBg: '#ffffff',
      inputBorder: '#c8d2e3',
      inputFocus: '#4f46e5',
      highlightBg: '#e0e7ff',
      tabActiveColor: '#4f46e5',
      tabActiveBorder: '#4f46e5',
      fontSans: FONT_SANS,
      fontMono: FONT_MONO,
    },
  },
  {
    id: 'aurora',
    name: '极光夜幕',
    shortLabel: '极光',
    description: '复刻海报的深海夜幕、翡翠极光与天青微光，玻璃卡片质感，沉静而高级',
    isDark: true,
    swatch: ['#34d399', '#0a1222'],
    chart: {
      axis: '#243552',
      split: '#1b283d',
      text: '#8896ac',
      legend: '#cbd5e1',
      tooltipBg: '#0d1729',
      tooltipBorder: '#1f2c40',
      tooltipText: '#f8fafc',
      history: '#f8fafc',
      trend: '#7c8ba1',
      conservative: '#7c8ba1',
      neutral: '#38bdf8',
      aggressive: '#34d399',
      target: '#fb7185',
      targetLabel: '#0a1222',
      accumulation: '#34d399',
      withdrawal: '#38bdf8',
      area: 'rgba(52, 211, 153, 0.12)',
      palette: ['#34d399', '#38bdf8', '#818cf8', '#fbbf24', '#fb7185', '#a78bfa', '#2dd4bf', '#f472b6'],
    },
    tokens: {
      bg: '#0a1222',
      surface: '#121b2c',
      surfaceAlt: '#182338',
      surfaceHover: '#1d2a42',
      surfaceHeader: '#0c1526',
      ink: '#f8fafc',
      ink2: '#cbd5e1',
      muted: '#7c8ba1',
      line: '#1d2a3f',
      lineStrong: '#33445f',
      lineSubtle: '#152136',
      primary: '#34d399',
      primaryHover: '#10b981',
      primarySoft: 'rgba(52, 211, 153, 0.14)',
      onPrimary: '#04121f',
      positive: '#34d399',
      negative: '#fb7185',
      warning: '#fbbf24',
      warningBg: 'rgba(251, 191, 36, 0.12)',
      warningBorder: 'rgba(251, 191, 36, 0.35)',
      successBg: 'rgba(52, 211, 153, 0.12)',
      successBorder: 'rgba(52, 211, 153, 0.35)',
      successText: '#6ee7b7',
      errorBg: 'rgba(251, 113, 133, 0.14)',
      errorBorder: 'rgba(251, 113, 133, 0.38)',
      errorText: '#fda4af',
      infoBg: 'rgba(56, 189, 248, 0.12)',
      infoBorder: 'rgba(56, 189, 248, 0.35)',
      infoText: '#7dd3fc',
      focusRing: 'rgba(52, 211, 153, 0.32)',
      overlay: 'rgba(4, 10, 20, 0.72)',
      shadowCard: '0 1px 0 rgba(255, 255, 255, 0.04) inset, 0 12px 30px rgba(3, 8, 18, 0.42)',
      shadowPop: '0 24px 64px rgba(0, 0, 0, 0.65)',
      radiusCard: '14px',
      radiusControl: '9px',
      radiusSm: '6px',
      cardTitleBg: 'linear-gradient(90deg, rgba(52, 211, 153, 0.16), rgba(56, 189, 248, 0.07) 48%, rgba(56, 189, 248, 0) 100%)',
      cardTitleColor: '#f8fafc',
      cardTitleBorder: '#1d2a3f',
      cardTitleSize: '12px',
      cardTitleWeight: '700',
      cardTitleSpacing: '0.05em',
      tableHeaderBg: '#0f1a2c',
      tableHeaderColor: '#94a3b8',
      tableHeaderBorder: '#263650',
      tableBorder: '#18243a',
      tableHover: 'rgba(52, 211, 153, 0.06)',
      tableStripe: 'transparent',
      detailBg: '#0c1729',
      subtableHeadBg: '#16233a',
      inputBg: '#0a1424',
      inputBorder: '#2a3a54',
      inputFocus: '#34d399',
      highlightBg: 'rgba(251, 191, 36, 0.25)',
      tabActiveColor: '#34d399',
      tabActiveBorder: '#34d399',
      fontSans: FONT_SANS,
      fontMono: FONT_MONO,
    },
  },
]

export const themes = THEME_LIST
export const themeMap = Object.fromEntries(THEME_LIST.map(t => [t.id, t])) as Record<ThemeId, ITheme>

const STORAGE_KEY = 'fire_calc_theme'

const LEGACY_THEME_IDS: Record<string, ThemeId> = {
  institutional: 'crimson',
  terminal: 'aurora',
}

function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && value in themeMap
}

function loadThemeId(): ThemeId {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (typeof stored === 'string' && stored in LEGACY_THEME_IDS)
      return LEGACY_THEME_IDS[stored]
    if (isThemeId(stored))
      return stored
  }
  catch {
    // localStorage 不可用时使用默认主题
  }
  return 'crimson'
}

function toCssVar(name: string): string {
  return `--${name.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}`
}

export function applyTheme(id: ThemeId) {
  const root = document.documentElement
  const theme = themeMap[id]
  root.dataset.theme = id
  root.style.colorScheme = theme.isDark ? 'dark' : 'light'

  for (const [key, value] of Object.entries(theme.tokens)) {
    if (typeof value === 'string')
      root.style.setProperty(toCssVar(key), value)
  }
}

export const themeId = ref<ThemeId>(loadThemeId())

export function setTheme(id: ThemeId) {
  themeId.value = id
  try {
    localStorage.setItem(STORAGE_KEY, id)
  }
  catch {
    // 忽略存储失败
  }
}

applyTheme(themeId.value)

watch(themeId, (id) => {
  applyTheme(id)
})

export function useTheme() {
  return {
    themeId,
    theme: computed(() => themeMap[themeId.value]),
    setTheme,
  }
}
