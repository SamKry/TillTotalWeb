import { Component, signal, output } from '@angular/core';
import { Icon } from './icon';
import { de } from '../i18n/de';
@Component({
  selector: 'tt-reset',
  imports: [Icon],
  template: ` <button
    class="slider"
    [attr.aria-label]="t.slide + ' · ' + t.reset"
    (pointerdown)="begin($event)"
    (pointermove)="move($event)"
    (pointerup)="end()"
    (pointercancel)="clear()"
    (click)="click($event)"
  >
    <span [style.transform]="'translateX(' + offset() + 'px)'"><tt-icon name="chevron" /></span>
    {{ t.slide }}
  </button>`,
})
export class Reset {
  t = de;
  offset = signal(0);
  confirm = output<void>();
  reset = output<void>();
  private start?: number;
  private max = 0;
  private moved = false;
  begin(e: PointerEvent) {
    this.moved = false;
    const el = e.currentTarget as HTMLElement;
    if (e.clientX - el.getBoundingClientRect().left > 64) return;
    el.setPointerCapture(e.pointerId);
    this.start = e.clientX;
    this.max = el.clientWidth - el.querySelector('span')!.offsetWidth - 6;
  }
  move(e: PointerEvent) {
    if (this.start === undefined) return;
    this.offset.set(Math.min(this.max, Math.max(0, e.clientX - this.start)));
    if (this.offset() > 5) this.moved = true;
  }
  end() {
    if (this.max && this.offset() > this.max * 0.85) this.reset.emit();
    this.clear();
  }
  clear() {
    this.start = undefined;
    this.offset.set(0);
  }
  click(e: MouseEvent) {
    if (e.detail === 0 || !this.moved) this.confirm.emit();
    this.moved = false;
  }
}
