export const APP_BRAND_NAME = 'P社联机盒子'
export const APP_BRAND_SUBTITLE = 'PARADOX MP BOX'
export const APP_RELEASE_LABEL = 'V1.3 Beta'

export const GAME_IDS = ['hoi4', 'vic3'] as const
export type GameId = typeof GAME_IDS[number]

export interface GameProfile {
  id: GameId
  name: string
  shortName: string
  englishName: string
  executable: string
  roomCodePrefix: string
  badge: string
}

export const GAME_PROFILES: Record<GameId, GameProfile> = {
  hoi4: {
    id: 'hoi4',
    name: '钢铁雄心 4',
    shortName: '钢铁雄心 4',
    englishName: 'Hearts of Iron IV',
    executable: 'hoi4.exe',
    roomCodePrefix: 'HOI4',
    badge: '完整支持',
  },
  vic3: {
    id: 'vic3',
    name: '维多利亚 3',
    shortName: '维多利亚 3',
    englishName: 'Victoria 3',
    executable: 'binaries/victoria3.exe',
    roomCodePrefix: 'VIC3',
    badge: '完整支持',
  },
}

export function getGameProfile(id: GameId): GameProfile {
  return GAME_PROFILES[id]
}
