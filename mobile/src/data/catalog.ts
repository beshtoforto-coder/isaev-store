export interface Flavor {
  id: 'Pomegranate' | 'Mango' | 'Calamansi' | 'Maracuja' | 'Guava'
  index: number
  name: string
  volume: number
  price: number
  photo: string
  tagline: string
  ingredients: string
  nutrition: string
  // Реальные студийные оттенки фонов фотографий банок + светлая палитра + 4 цвета волны для sweepPage
  bgRadial: string
  lightBgRadial: string
  surfaceHex: string
  glowPrimary: string
  glowSecondary: string
  sweepColors: [string, string, string, string]
}

export const FLAVORS: Flavor[] = [
  {
    id: 'Pomegranate',
    index: 0,
    name: 'Гранат',
    volume: 330,
    price: 230,
    photo: '/assets/Pomegranate.jpg',
    tagline: 'Терпкий гранат и мягкое яблоко прямого отжима. Без сахара и ароматизаторов.',
    ingredients:
      'вода питьевая подготовленная, яблочный сок прямого отжима, сок гранатовый концентрированный, сорбат калия.',
    nutrition: '122 кДж / 29.3 ккал. Белки — 1.8 г, жиры — 0.1 г, углеводы — 5.5 г.',
    bgRadial: 'radial-gradient(circle at 50% 28%, #9b1d24 0%, #761519 46%, #45090c 100%)',
    lightBgRadial: 'radial-gradient(circle at 50% 24%, #fff7f6 0%, #f7e6e4 52%, #ebd0cd 100%)',
    surfaceHex: '#761519',
    glowPrimary: '#ff6b78',
    glowSecondary: '#ff9aa2',
    sweepColors: ['#45090c', '#b30930', '#ff7180', '#ffe4e3'],
  },
  {
    id: 'Mango',
    index: 1,
    name: 'Манго',
    volume: 330,
    price: 200,
    photo: '/assets/Mango.jpg',
    tagline: 'Манго в двух текстурах: сок и нежное пюре спелого плода на яблочной основе.',
    ingredients:
      'вода питьевая подготовленная, яблочный сок прямого отжима, сок манго, пюре манго.',
    nutrition: '112 кДж / 28.1 ккал. Белки — 2.1 г, жиры — 0 г, углеводы — 5.5 г.',
    bgRadial: 'radial-gradient(circle at 50% 28%, #267058 0%, #1c5845 48%, #0f3327 100%)',
    lightBgRadial: 'radial-gradient(circle at 50% 24%, #f7fbf8 0%, #e4f0ea 52%, #cfe3d8 100%)',
    surfaceHex: '#1c5845',
    glowPrimary: '#ffb84d',
    glowSecondary: '#4cd6a8',
    sweepColors: ['#0f3327', '#1c5845', '#ffb84d', '#ffefd2'],
  },
  {
    id: 'Calamansi',
    index: 2,
    name: 'Каламанси',
    volume: 330,
    price: 220,
    photo: '/assets/Calamansi.jpg',
    tagline: 'Яркая цитрусовая кислинка каламанси на мягкой яблочной основе.',
    ingredients:
      'вода питьевая подготовленная, яблочный сок прямого отжима, пюре каламанси, сорбат калия.',
    nutrition: '112 кДж / 28.1 ккал. Белки — 2.1 г, жиры — 0 г, углеводы — 5.5 г.',
    bgRadial: 'radial-gradient(circle at 50% 28%, #1ba685 0%, #13886c 48%, #094f3e 100%)',
    lightBgRadial: 'radial-gradient(circle at 50% 24%, #f4fcf9 0%, #dff3ec 52%, #c6e8dc 100%)',
    surfaceHex: '#13886c',
    glowPrimary: '#a8f08a',
    glowSecondary: '#4ef2c8',
    sweepColors: ['#094f3e', '#13886c', '#7dc676', '#e2f5cf'],
  },
  {
    id: 'Maracuja',
    index: 3,
    name: 'Маракуйя',
    volume: 330,
    price: 280,
    photo: '/assets/Maracuja.jpg',
    tagline: 'Тропическая маракуйя и яблочный сок. Сочная кислинка в каждом глотке.',
    ingredients:
      'вода питьевая подготовленная, яблочный сок прямого отжима, пюре маракуйя, сорбат калия.',
    nutrition: '122 кДж / 29.6 ккал. Белки — 1.8 г, жиры — 0 г, углеводы — 5.8 г.',
    bgRadial: 'radial-gradient(circle at 50% 28%, #4b2b88 0%, #301c59 48%, #180c30 100%)',
    lightBgRadial: 'radial-gradient(circle at 50% 24%, #f9f6ff 0%, #ebe4f8 52%, #d9ccf0 100%)',
    surfaceHex: '#301c59',
    glowPrimary: '#c88dff',
    glowSecondary: '#ffcb6b',
    sweepColors: ['#180c30', '#69359f', '#c28bea', '#f2e7ff'],
  },
  {
    id: 'Guava',
    index: 4,
    name: 'Гуава',
    volume: 330,
    price: 260,
    photo: '/assets/Guava.jpg',
    tagline: 'Тропическое настроение: сок и пюре спелой розовой гуавы в одной банке.',
    ingredients:
      'вода питьевая подготовленная, яблочный сок прямого отжима, сок гуавы концентрированный, пюре гуава, сорбат калия.',
    nutrition: '184 кДж / 43 ккал. Белки — 1.8 г, жиры — 0 г, углеводы — 9 г.',
    bgRadial: 'radial-gradient(circle at 50% 28%, #2b8236 0%, #1d6326 48%, #0e3814 100%)',
    lightBgRadial: 'radial-gradient(circle at 50% 24%, #f6fbf5 0%, #e4f2e3 52%, #cee6cc 100%)',
    surfaceHex: '#1d6326',
    glowPrimary: '#ff8da1',
    glowSecondary: '#7be082',
    sweepColors: ['#0e3814', '#1d6326', '#ff8da1', '#ffe3e6'],
  },
]

export const BOX_SIZES = [6, 12, 24] as const
export type BoxSize = (typeof BOX_SIZES)[number]

export const BOX_DISCOUNTS: Record<BoxSize, number> = {
  6: 0,
  12: 5,
  24: 10,
}

export const DEMO_PROMOS: Record<string, number> = {
  TEST: 10,
  ISAEV10: 10,
}

export interface CartLine {
  key: string
  ids: number[] // 1 элемент = отдельная банка; 6/12/24 = собранная коробка
  qty: number
}

export interface ReviewItem {
  id: string
  name: string
  flavorIndex: number
  rating: number
  text: string
  date: string
  demo: boolean
}

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: 'r1',
    name: 'Алина',
    flavorIndex: 0,
    rating: 5,
    text: 'Гранат не приторный, реально чувствуется терпкость и свежесть яблочного сока.',
    date: 'Пример',
    demo: true,
  },
  {
    id: 'r2',
    name: 'Дмитрий',
    flavorIndex: 2,
    rating: 5,
    text: 'Каламанси — идеальный цитрус после тренировки, особенно холодным.',
    date: 'Пример',
    demo: true,
  },
  {
    id: 'r3',
    name: 'София',
    flavorIndex: 3,
    rating: 5,
    text: 'Собрали коробку на 12 банок, маракуйя и манго разошлись первыми.',
    date: 'Пример',
    demo: true,
  },
]

export function formatRub(amount: number): string {
  return amount.toLocaleString('ru-RU') + ' ₽'
}

export function lineUnitPrice(ids: number[]): number {
  const sum = ids.reduce((acc, idx) => acc + FLAVORS[idx].price, 0)
  const discount = ids.length === 6 || ids.length === 12 || ids.length === 24 ? BOX_DISCOUNTS[ids.length] : 0
  return Math.round((sum * (100 - discount)) / 100)
}

export function formatMixSummary(ids: number[]): string {
  return FLAVORS.map((f, idx) => {
    const count = ids.filter((x) => x === idx).length
    return count > 0 ? `${f.name} × ${count}` : ''
  })
    .filter(Boolean)
    .join(', ')
}
