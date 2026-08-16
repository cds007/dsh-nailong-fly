import type { ComponentType } from 'react'

/** Dock strip component registered into `conversation.input.dock`. */
export interface NaiLongFlyDockProps {
  session?: { running?: boolean } | undefined
  input?: unknown
  sessionId?: string | undefined
  [key: string]: unknown
}

export declare const NaiLongFlyDock: ComponentType<NaiLongFlyDockProps>
export declare const inject: string[]
export declare function apply(ctx: unknown): void
