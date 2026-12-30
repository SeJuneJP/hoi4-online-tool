import type { Tab } from '../ui'

export const shortcuts = [
  { tab: 'diagnostics', title: '联机体检', summary: '检测系统代理、Windows 防火墙与安全缓存占用' },
  { tab: 'settings', title: '设置', summary: '安全缓存清理、游戏目录与深色模式' },
] satisfies { tab: Exclude<Tab, 'home'>; title: string; summary: string }[]
