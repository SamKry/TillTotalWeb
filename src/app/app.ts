import {
  Component,
  computed,
  effect,
  ElementRef,
  signal,
  viewChild,
  inject,
  HostListener,
} from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { TillStore } from './state/till-store';
import { categories, currencies, currency, Category, rows, Row } from './domain/catalog';
import { format } from './domain/money';
import { Amount } from './features/amount';
import { CountingRow } from './features/row';
import { Icon } from './features/icon';
import { Summary } from './features/summary';
import { de } from './i18n/de';
import { Screen, tap } from './device/device';

type Tab = Category | 'other' | 'summary';
type Dialog = 'settings' | 'switch' | 'actions' | 'reset' | 'discard';
@Component({
  selector: 'tt-app',
  imports: [Amount, CountingRow, Icon, Summary],
  templateUrl: './app.html',
})
export class App {
  s = new TillStore();
  t = de;
  format = format;
  currencies = currencies;
  tab = signal<Tab>('coins');
  tabs = computed<Tab[]>(() => [
    ...categories.filter((k) => this.s.currency()[k].length),
    'other',
    'summary',
  ]);
  list = computed(() => {
    const tab = this.tab();
    return tab === 'summary' || tab === 'other' ? [] : rows(this.s.currency(), tab);
  });
  subtotal = computed(() => {
    const tab = this.tab();
    return tab === 'summary'
      ? 0
      : tab === 'other'
        ? this.s.totals().other
        : this.s.totals().subtotals[tab];
  });
  generation = signal(0);
  modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  mode = signal<Dialog>('settings');
  selected = signal<Row | null>(null);
  next = signal('');
  switchError = signal(false);
  wakeFailed = signal(false);
  native = Capacitor.isNativePlatform();
  offline = signal(false);
  update = signal(false);
  private screen = new Screen();
  private awake = computed(() => this.s.draft().keepAwake);
  private sw = inject(SwUpdate);
  constructor() {
    void this.s.load();
    effect(() => {
      if (this.s.status() === 'ready') this.wake(this.awake());
    });
    if (this.sw.isEnabled) {
      this.sw.versionUpdates.subscribe((event) => {
        if (event.type === 'VERSION_READY') this.update.set(true);
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => this.checkCache());
      navigator.serviceWorker.ready.then(() => this.checkCache());
    }
    if (this.native) {
      this.offline.set(true);
      void NativeApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) void this.s.flush();
      });
      if (Capacitor.getPlatform() === 'android')
        void NativeApp.addListener('backButton', () => {
          if (this.modal().nativeElement.open) this.close();
          else if (this.tab() !== this.tabs()[0]) this.navigate(this.tabs()[0]);
          else void NativeApp.minimizeApp();
        });
    }
  }
  private async checkCache() {
    if (!navigator.serviceWorker.controller) return;
    try {
      const response = await fetch(new URL('ngsw/state', document.baseURI));
      this.offline.set(response.ok && (await response.text()).includes('Driver state: NORMAL'));
    } catch {
      this.offline.set(false);
    }
  }
  private wake(on: boolean) {
    this.screen.set(on).then(
      () => this.wakeFailed.set(false),
      () => this.wakeFailed.set(on),
    );
  }
  @HostListener('window:resize') resize() {
    if (this.tab() === 'summary' && window.matchMedia('(min-width:881px)').matches)
      this.navigate(this.tabs()[0]);
  }
  @HostListener('document:visibilitychange') visibility() {
    if (document.hidden) void this.s.flush();
    else if (this.s.status() === 'ready') {
      this.wake(this.s.draft().keepAwake);
      if (this.sw.isEnabled)
        void this.sw
          .checkForUpdate()
          .then((available) => {
            if (available) this.update.set(true);
          })
          .catch(() => {});
    }
  }
  async refresh() {
    await this.s.flush();
    if (!this.s.failed() && !this.s.saving()) location.reload();
  }
  navigate(tab: Tab) {
    this.tab.set(tab);
    window.scrollTo(0, 0);
  }
  pick(el: HTMLSelectElement) {
    const target = el.value;
    el.value = this.s.currency().code;
    if (target === el.value) return;
    this.next.set(target);
    this.open('switch');
  }
  open(mode: Dialog, row: Row | null = null) {
    this.selected.set(row);
    this.mode.set(mode);
    this.switchError.set(false);
    const el = this.modal().nativeElement;
    if (!el.open) el.showModal();
    requestAnimationFrame(() => el.querySelector<HTMLButtonElement>('[data-first]')?.focus());
  }
  close() {
    if (!this.s.replacing()) this.modal().nativeElement.close();
  }
  action(delta: -1 | 0 | 1 | 10) {
    const key = this.selected()!.key;
    this.s.setQuantity(key, delta ? (this.s.draft().quantities[key] ?? 0) + delta : 0);
    this.generation.update((n) => n + 1);
    tap();
    this.close();
  }
  async replace(mode: Dialog = 'reset') {
    const target =
      mode === 'switch' ? currency(this.next()) : mode === 'discard' ? currency() : undefined;
    if (await this.s.replace(target)) {
      this.generation.update((n) => n + 1);
      if (target) this.navigate(this.tabs()[0]);
      tap();
      this.close();
    } else {
      if (!this.modal().nativeElement.open) this.open(mode);
      this.switchError.set(true);
    }
  }
  payment(index: number, value?: number) {
    const list = [...this.s.draft().otherPayments];
    if (value === undefined) {
      list.splice(index, 1);
      this.generation.update((n) => n + 1);
    } else list[index] = value;
    this.s.edit({ otherPayments: list });
  }
  addPayment() {
    this.payment(this.s.draft().otherPayments.length, 0);
    requestAnimationFrame(() =>
      Array.from(document.querySelectorAll<HTMLInputElement>('.payments input')).at(-1)?.focus(),
    );
  }
}
