export type NativeBackIntent = 'exit' | 'back' | 'home';

export function nativeBackIntent(pathname: string, historyState: unknown): NativeBackIntent {
  if (pathname === '/') return 'exit';
  if (!historyState || typeof historyState !== 'object' || !('idx' in historyState)) return 'home';
  const index = historyState.idx;
  return typeof index === 'number' && index > 0 ? 'back' : 'home';
}
