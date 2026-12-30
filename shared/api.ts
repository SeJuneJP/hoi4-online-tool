import type { GameId } from './games'
import type { DiagnosticReport, GameEnvironment, GamePaths } from './types'

// 公开仓库仅保留前端 UI 与基础本地体检所需的接口声明，核心联机通道与 DLL 模块未包含在内。
export interface DesktopApi {
  adminStatus(): Promise<boolean>
  selectGame(gameId: GameId): Promise<GameEnvironment>
  environment(): Promise<GameEnvironment>
  browse(key: keyof GamePaths): Promise<GameEnvironment>
  diagnostics(): Promise<DiagnosticReport>
  cacheBytes(): Promise<number>
  clean(): Promise<GameEnvironment>
  openDocuments(): Promise<void>
  openGithub(): Promise<void>
  copy(text: string): Promise<void>
  relaunchAdmin(): Promise<void>
}
