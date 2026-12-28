export interface PlatformInfo {
  userAgent: string;
  maxTouchPoints: number;
}

/** O iPadOS se apresenta como Mac; o toque é o que o diferencia. */
export function isIos({ userAgent, maxTouchPoints }: PlatformInfo): boolean {
  return /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}
