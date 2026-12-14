import { Component, input, computed, output, signal, viewChildren } from '@angular/core';
import { Row } from '../domain/catalog';
import { format } from '../domain/money';
import { tap } from '../device/device';
import { de } from '../i18n/de';
import { Amount } from './amount';
import { Icon } from './icon';
@Component({ selector: 'tt-row', imports: [Amount, Icon], templateUrl: './row.html' })
export class CountingRow {
  row = input.required<Row>();
  digits = input.required<number>();
  count = input.required<number>();
  quantity = output<number>();
  actions = output<void>();
  fields = viewChildren(Amount);
  t = de;
  format = format;
  denomination = computed(() =>
    new Intl.NumberFormat(undefined, {
      useGrouping: false,
      maximumFractionDigits: this.digits(),
    }).format(this.row().value / 10 ** this.digits()),
  );
  label = computed(
    () =>
      format(this.row().value, this.digits()) +
      (this.row().coin
        ? ' · ' + this.row().value / this.row().coin! + ' × ' + format(this.row().coin!, this.digits())
        : ''),
  );
  drag = signal(0);
  private start?: { x: number; y: number };
  private timer?: ReturnType<typeof setTimeout>;
  fromInput(index: number, n: number) {
    this.fields()[1 - index].text.set(null);
    this.quantity.emit(n);
  }
  change(n: number) {
    this.fields().forEach((f) => f.text.set(null));
    this.quantity.emit(n);
    tap();
  }
  private handled = false;
  select(e: MouseEvent) {
    if (e.detail === 0 || !this.handled) this.actions.emit();
  }
  context(e: MouseEvent) {
    if ((e.target as HTMLElement).closest('input')) return;
    e.preventDefault();
    this.cancel();
    if (!this.handled) this.actions.emit();
    this.handled = true;
  }
  begin(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || (e.target as HTMLElement).closest('input,.correction')) return;
    this.handled = false;
    this.start = { x: e.clientX, y: e.clientY };
    const surface = (e.target as HTMLElement).closest('.face') ?? (e.currentTarget as HTMLElement);
    surface.setPointerCapture(e.pointerId);
    this.timer = setTimeout(() => {
      this.handled = true;
      this.cancel();
      this.actions.emit();
    }, 550);
  }
  move(e: PointerEvent) {
    if (!this.start) return;
    const x = e.clientX - this.start.x;
    if (Math.abs(e.clientY - this.start.y) > 24) {
      this.handled = true;
      this.cancel();
      return;
    }
    if (Math.abs(x) > 6) {
      this.handled = true;
      clearTimeout(this.timer);
    }
    this.drag.set(Math.min(60, Math.max(-60, x)));
  }
  end() {
    if (this.drag() < -42) this.change(this.count() + 1);
    if (this.drag() > 42 && this.count()) this.change(this.count() - 1);
    this.cancel();
  }
  cancel() {
    clearTimeout(this.timer);
    this.start = undefined;
    this.drag.set(0);
  }
  ngOnDestroy() {
    clearTimeout(this.timer);
  }
}
