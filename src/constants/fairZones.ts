import type { FairZoneKey, FairZoneMeta } from '@/types/fairMap'

/** Default map overview centered on Jonai-zaka to Kyohan, Mashiko (for Leaflet only — never rendered in UI) */
export const MASHIKO_FAIR_CENTER: [number, number] = [36.4656, 140.1002]
export const MASHIKO_FAIR_DEFAULT_ZOOM = 16

export const FAIR_ZONES: readonly FairZoneMeta[] = [
  {
    key: 'jonaizaka',
    prefix: 'A',
    center: [36.4653, 140.0982],
    zoom: 17,
    color: '#9A4D2A',
    haloColor: 'rgba(154, 77, 42, 0.14)',
    name: {
      ja: '城内坂通り',
      en: 'Jonai-zaka Main Street',
      zh: '城内坂主街',
    },
    tagline: {
      ja: 'メインストリート沿いのギャラリー・テント群',
      en: 'Main thoroughfare galleries & hillside tents',
      zh: '沿坡主街的画廊与帐篷市集区',
    },
  },
  {
    key: 'kyohan',
    prefix: 'B',
    center: [36.466, 140.1052],
    zoom: 17,
    color: '#2F6B5D',
    haloColor: 'rgba(47, 107, 93, 0.14)',
    name: {
      ja: '共販センター周辺',
      en: 'Kyohan Center Area',
      zh: '共贩中心周边',
    },
    tagline: {
      ja: '大狸像周辺のにぎやかな大型テントエリア',
      en: 'Lively plaza tents near the giant tanuki landmark',
      zh: '大狸雕像周边的热闹大型帐篷区',
    },
  },
  {
    key: 'iseki',
    prefix: 'C',
    center: [36.4638, 140.1048],
    zoom: 17,
    color: '#B57B2B',
    haloColor: 'rgba(181, 123, 43, 0.14)',
    name: {
      ja: '遺跡広場',
      en: 'Iseki Hiroba Tent Plaza',
      zh: '遗迹广场',
    },
    tagline: {
      ja: '陶芸の丘・美術館そばの高台テント広場',
      en: 'Hilltop open-air tent plaza by Ceramic Messe Mashiko',
      zh: '陶艺之丘与美术馆旁的高台露天帐篷广场',
    },
  },
  {
    key: 'kenmoku',
    prefix: 'D',
    center: [36.4674, 140.1012],
    zoom: 17,
    color: '#5C5470',
    haloColor: 'rgba(92, 84, 112, 0.14)',
    name: {
      ja: '見目陶苑周辺',
      en: 'Kenmoku / Ceramic Village Area',
      zh: '见目陶苑周边',
    },
    tagline: {
      ja: '城内坂北側の土空間・古民家ギャラリー散策エリア',
      en: 'Courtyard galleries & heritage lanes north of Jonai-zaka',
      zh: '城内坂北侧庭院画廊与传统窑房交错的漫步区',
    },
  },
  {
    key: 'satoyama',
    prefix: 'E',
    center: [36.4671, 140.0952],
    zoom: 17,
    color: '#4F6D42',
    haloColor: 'rgba(79, 109, 66, 0.14)',
    name: {
      ja: '路地裏・里山エリア',
      en: 'Sato-yama / Side Alley Stalls',
      zh: '小巷・里山区域',
    },
    tagline: {
      ja: '静かな裏道と木立に佇む隠れ家テント',
      en: 'Quiet back-alley stalls nestled along wooded slopes',
      zh: '掩映于林间与静谧小巷的宝藏摊位',
    },
  },
] as const

export const FAIR_ZONE_MAP: Record<FairZoneKey, FairZoneMeta> =
  Object.fromEntries(FAIR_ZONES.map((z) => [z.key, z])) as Record<
    FairZoneKey,
    FairZoneMeta
  >

export function isFairZoneKey(value: string): value is FairZoneKey {
  return value in FAIR_ZONE_MAP
}

export type FairLandmarkKind =
  'station' | 'museum' | 'tanuki' | 'info' | 'bus' | 'kiln'

export interface FairPublicLandmark {
  id: string
  kind: FairLandmarkKind
  /** Approximate public placement for map rendering only — never displayed in UI */
  lat: number
  /** Approximate public placement for map rendering only — never displayed in UI */
  lng: number
  name: Record<'ja' | 'en' | 'zh', string>
  note: Record<'ja' | 'en' | 'zh', string>
}

/**
 * Recognizable public Mashiko landmarks for geographic orientation only.
 * Positioned from public Google Maps / OpenStreetMap references around Jonai-zaka.
 */
export const FAIR_PUBLIC_LANDMARKS: readonly FairPublicLandmark[] = [
  {
    id: 'mashiko-station-dir',
    kind: 'station',
    lat: 36.4648,
    lng: 140.0927,
    name: {
      ja: '← 益子駅方面',
      en: '← Mashiko Station',
      zh: '← 益子站方向',
    },
    note: {
      ja: '真岡鐵道 益子駅へ（徒歩約15分）',
      en: 'Toward Moka Railway Mashiko Station (~15 min walk)',
      zh: '前往真冈铁道益子站（步行约15分钟）',
    },
  },
  {
    id: 'jonaizaka-intersection',
    kind: 'info',
    lat: 36.4651,
    lng: 140.0952,
    name: {
      ja: '城内坂交差点',
      en: 'Jonai-zaka Intersection',
      zh: '城内坂十字路口',
    },
    note: {
      ja: '城内坂メインストリート入口',
      en: 'Western gateway to Jonai-zaka Main Street',
      zh: '城内坂主街西侧入口',
    },
  },
  {
    id: 'jonaizaka-bus-stop',
    kind: 'bus',
    lat: 36.4656,
    lng: 140.0997,
    name: {
      ja: '城内坂バス停',
      en: 'Jonai-zaka Bus Stop',
      zh: '城内坂巴士站',
    },
    note: {
      ja: '宇都宮・益子駅方面 路線バス停',
      en: 'Local bus stop for Utsunomiya & Mashiko Station',
      zh: '往返宇都宫与益子站的公交站',
    },
  },
  {
    id: 'giant-tanuki',
    kind: 'tanuki',
    lat: 36.4658,
    lng: 140.1058,
    name: {
      ja: '大狸像（共販センター）',
      en: 'Giant Tanuki Landmark',
      zh: '大狸雕像（共贩中心）',
    },
    note: {
      ja: '益子焼窯元共販センター前のシンボル',
      en: 'Iconic landmark in front of Mashiko Kyohan Center',
      zh: '益子烧共贩中心前的标志性地标',
    },
  },
  {
    id: 'ceramic-museum',
    kind: 'museum',
    lat: 36.4652,
    lng: 140.1042,
    name: {
      ja: '益子陶芸美術館',
      en: 'Mashiko Ceramic Museum',
      zh: '益子陶艺美术馆',
    },
    note: {
      ja: '陶芸メッセ・益子（公共文化施設）',
      en: 'Ceramic Messe Mashiko public museum complex',
      zh: '陶艺Messe益子公共文化设施',
    },
  },
  {
    id: 'climbing-kiln',
    kind: 'kiln',
    lat: 36.4678,
    lng: 140.1026,
    name: {
      ja: '登り窯エリア',
      en: 'Historic Climbing Kiln',
      zh: '传统登窑区',
    },
    note: {
      ja: '伝統的な登り窯が点在する窯元散策路',
      en: 'Heritage noborigama kiln lane near Kenmoku',
      zh: '见目周边保留传统登窑的漫步小径',
    },
  },
] as const
