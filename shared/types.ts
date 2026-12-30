import type { GameId } from './games'

export interface GamePaths {
  installPath?: string
  docsPath?: string
}

export interface GameEnvironment {
  gameId?: GameId
  gameName?: string
  installPath: string
  docsPath: string
  gameFound: boolean
  docsFound: boolean
  version: string
  vanillaChecksum?: string
  runtimeChecksum?: string
}

export interface DiagnosticItem {
  id: string
  label: string
  level: 'ok' | 'warning' | 'error'
  detail: string
}

export interface DiagnosticReport {
  items: DiagnosticItem[]
  firewallCommand: string
  cacheBytes: number
}
