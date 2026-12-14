import { signal, computed } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { currency, Currency } from '../domain/catalog';
import { Draft, empty, reconcile, restore } from '../domain/till';

export class DraftStorage {
  private key = 'tilltotal.draft';
  async read() {
    return (await Preferences.get({ key: this.key })).value;
  }
  async write(value: string) {
    await Preferences.set({ key: this.key, value });
  }
}

export class TillStore {
  private current = signal(empty());
  readonly draft = this.current.asReadonly();
  readonly currency = computed(() => currency(this.draft().activeCurrency));
  readonly totals = computed(() => reconcile(this.draft()));
  readonly status = signal<'loading' | 'ready' | 'corrupt'>('loading');
  readonly saving = signal(false);
  readonly failed = signal(false);
  readonly replacing = signal(false);
  readonly overflow = signal(false);
  private tail = Promise.resolve();
  private revision = 0;
  constructor(private storage: Pick<DraftStorage, 'read' | 'write'> = new DraftStorage()) {}
  async load() {
    this.status.set('loading');
    try {
      this.current.set(restore(await this.storage.read()));
      this.status.set('ready');
    } catch {
      this.status.set('corrupt');
    }
  }
  private persist(next: Draft) {
    const id = ++this.revision;
    this.saving.set(true);
    const saved = this.tail.then(() => this.storage.write(JSON.stringify(next)));

    const result = saved
      .then(
        () => true,
        () => false,
      )
      .then((ok) => {
        if (id === this.revision) {
          this.failed.set(!ok);
          this.saving.set(false);
        }
        return ok;
      });
    this.tail = result.then(() => {});
    return result;
  }
  flush() {
    return this.tail;
  }
  edit(
    patch: Partial<Pick<Draft, 'float' | 'expected' | 'otherPayments' | 'quantities' | 'keepAwake'>>,
  ) {
    if (this.replacing() || this.status() !== 'ready') return false;
    const next = { ...this.draft(), ...patch };
    try {
      reconcile(next);
    } catch {
      this.overflow.set(true);
      return false;
    }
    this.overflow.set(false);
    this.current.set(next);
    void this.persist(next);
    return true;
  }
  setQuantity(key: string, n: number) {
    if (!Number.isSafeInteger(n) || n < 0) return false;
    return this.edit({ quantities: { ...this.draft().quantities, [key]: n } });
  }
  retry() {
    return this.persist(this.draft());
  }
  async replace(target?: Currency) {
    if (this.replacing()) return false;
    this.replacing.set(true);
    const next = empty(target ?? this.currency(), this.draft().keepAwake);
    if (!target) next.float = this.draft().float;
    const ok = await this.persist(next);
    if (ok) {
      this.current.set(next);
      this.overflow.set(false);
      this.status.set('ready');
    }
    this.replacing.set(false);
    return ok;
  }
}
