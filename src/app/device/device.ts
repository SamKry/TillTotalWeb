import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
export function tap() {
  if (Capacitor.isNativePlatform()) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}
export class Screen {
  private lock?: WakeLockSentinel;
  private queue = Promise.resolve();
  set(on: boolean) {
    const task = this.queue.then(async () => {
      if (Capacitor.isNativePlatform()) {
        await (on ? KeepAwake.keepAwake() : KeepAwake.allowSleep());
      } else if (on) {
        if (!this.lock || this.lock.released) this.lock = await navigator.wakeLock.request('screen');
      } else {
        await this.lock?.release();
      }
    });
    this.queue = task.catch(() => {});
    return task;
  }
}
