import { computed, ref, watch } from 'vue'

export type ThemeId = 'institutional' | 'editorial' | 'saas' | 'terminal'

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
    id: 'institutional',
    name: '机构研报',
    shortLabel: '研报',
    description: '冷灰蓝、克制可信，适合专业理财工具与数据密集表格',
    isDark: false,
    swatch: ['#1d4ed8', '#f2f5f9'],
    tokens: {
      bg: '#f2f5f9',
      surface: '#ffffff',
      surfaceAlt: '#f6f8fc',
      surfaceHover: '#eef3f9',
      surfaceHeader: '#f8fafc',
      ink: '#0f172a',
      ink2: '#334155',
      muted: '#5c6b80',
      line: '#dbe2ec',
      lineStrong: '#b9c4d4',
      lineSubtle: '#edf1f6',
      primary: '#1d4ed8',
      primaryHover: '#1e40af',
      primarySoft: '#e7eeff',
      onPrimary: '#ffffff',
      positive: '#0f766e',
      negative: '#b91c1c',
      warning: '#b45309',
      warningBg: '#fff7e6',
      warningBorder: '#f0d49c',
      successBg: '#e8f6f0',
      successBorder: '#b5dfd0',
      successText: '#0e6253',
      errorBg: '#fdecec',
      errorBorder: '#f2c0c0',
      errorText: '#a11818',
      infoBg: '#e9f0ff',
      infoBorder: '#bacdff',
      infoText: '#1d4ed8',
      focusRing: 'rgba(29, 78, 216, 0.28)',
      overlay: 'rgba(15, 23, 42, 0.48)',
      shadowCard: '0 1px 2px rgba(15, 23, 42, 0.05), 0 6px 18px rgba(15, 23, 42, 0.05)',
      shadowPop: '0 20px 48px rgba(15, 23, 42, 0.20)',
      radiusCard: '10px',
      radiusControl: '7px',
      radiusSm: '5px',
      cardTitleBg: '#f8fafc',
      cardTitleColor: '#334155',
      cardTitleBorder: '#dbe2ec',
      cardTitleSize: '12px',
      cardTitleWeight: '700',
      cardTitleSpacing: '0.05em',
      tableHeaderBg: '#f1f5fa',
      tableHeaderColor: '#475569',
      tableHeaderBorder: '#c7d2e0',
      tableBorder: '#edf1f6',
      tableHover: '#f7faff',
      tableStripe: 'transparent',
      detailBg: '#f7f9fc',
      subtableHeadBg: '#e9eff7',
      inputBg: '#ffffff',
      inputBorder: '#c6d0de',
      inputFocus: '#1d4ed8',
      highlightBg: '#fef3c7',
      tabActiveColor: '#1d4ed8',
      tabActiveBorder: '#1d4ed8',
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
    id: 'terminal',
    name: '深色终端',
    shortLabel: '终端',
    description: '深蓝黑底配高对比霓虹色，适合长时间盯盘与数据分析',
    isDark: true,
    swatch: ['#38bdf8', '#0f1a2c'],
    chart: {
      axis: '#314965',
      split: '#1a2a42',
      text: '#93a7c2',
      legend: '#a7bbd4',
      tooltipBg: '#0e1a2e',
      tooltipBorder: '#2b4060',
      tooltipText: '#e7eef8',
      history: '#e7eef8',
      trend: '#64748b',
      conservative: '#64748b',
      neutral: '#38bdf8',
      aggressive: '#34d399',
      target: '#f87171',
      targetLabel: '#0b1220',
      accumulation: '#38bdf8',
      withdrawal: '#34d399',
      area: 'rgba(56, 189, 248, 0.12)',
      palette: ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#60a5fa', '#fb923c', '#22d3ee'],
    },
    tokens: {
      bg: '#080e1a',
      surface: '#0f1a2c',
      surfaceAlt: '#15233a',
      surfaceHover: '#1b2d48',
      surfaceHeader: '#0c1525',
      ink: '#e7eef8',
      ink2: '#c2cfe1',
      muted: '#93a7c2',
      line: '#22344f',
      lineStrong: '#3a5375',
      lineSubtle: '#17263c',
      primary: '#38bdf8',
      primaryHover: '#0ea5e9',
      primarySoft: 'rgba(56, 189, 248, 0.14)',
      onPrimary: '#04121f',
      positive: '#34d399',
      negative: '#f87171',
      warning: '#fbbf24',
      warningBg: 'rgba(251, 191, 36, 0.12)',
      warningBorder: 'rgba(251, 191, 36, 0.35)',
      successBg: 'rgba(52, 211, 153, 0.12)',
      successBorder: 'rgba(52, 211, 153, 0.35)',
      successText: '#6ee7b7',
      errorBg: 'rgba(248, 113, 113, 0.12)',
      errorBorder: 'rgba(248, 113, 113, 0.35)',
      errorText: '#fca5a5',
      infoBg: 'rgba(56, 189, 248, 0.12)',
      infoBorder: 'rgba(56, 189, 248, 0.35)',
      infoText: '#7dd3fc',
      focusRing: 'rgba(56, 189, 248, 0.35)',
      overlay: 'rgba(2, 6, 15, 0.72)',
      shadowCard: '0 1px 0 rgba(255, 255, 255, 0.03) inset, 0 10px 28px rgba(0, 0, 0, 0.35)',
      shadowPop: '0 24px 64px rgba(0, 0, 0, 0.65)',
      radiusCard: '10px',
      radiusControl: '7px',
      radiusSm: '5px',
      cardTitleBg: '#0c1525',
      cardTitleColor: '#a7bbd4',
      cardTitleBorder: '#22344f',
      cardTitleSize: '12px',
      cardTitleWeight: '700',
      cardTitleSpacing: '0.05em',
      tableHeaderBg: '#132138',
      tableHeaderColor: '#9db2cd',
      tableHeaderBorder: '#2b4060',
      tableBorder: '#1a2a42',
      tableHover: 'rgba(56, 189, 248, 0.06)',
      tableStripe: 'transparent',
      detailBg: '#0b1525',
      subtableHeadBg: '#182a44',
      inputBg: '#0a1423',
      inputBorder: '#2b4060',
      inputFocus: '#38bdf8',
      highlightBg: 'rgba(245, 158, 11, 0.25)',
      tabActiveColor: '#38bdf8',
      tabActiveBorder: '#38bdf8',
      fontSans: FONT_SANS,
      fontMono: FONT_MONO,
    },
  },
]

export const themes = THEME_LIST
export const themeMap = Object.fromEntries(THEME_LIST.map(t => [t.id, t])) as Record<ThemeId, ITheme>

const STORAGE_KEY = 'fire_calc_theme'

function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && value in themeMap
}

function loadThemeId(): ThemeId {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isThemeId(stored))
      return stored
  }
  catch {
    // localStorage 不可用时使用默认主题
  }
  return 'institutional'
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
