import { Component, input, output, signal, computed } from '@angular/core';
import { parseAmount, plain, format, alternatives } from '../domain/money';
import { de } from '../i18n/de';

@Component({
  selector: 'tt-amount',
  template: ` <input
      type="text"
      autocomplete="off"
      [attr.aria-label]="label()"
      [attr.aria-invalid]="invalid()"
      [attr.inputmode]="digits() ? 'decimal' : 'numeric'"
      [placeholder]="placeholder() ?? format(0, digits())"
      [value]="display()"
      (focus)="focus($event)"
      (blur)="blur()"
      (input)="change($event)"
      (keydown.enter)="commit($event)"
      (keydown.escape)="cancel($event)"
    />
    @if (invalid()) {
      <div class="correction" role="alert">
        @if (choices().length) {
          <span>{{ t.choose }}</span>
          @for (n of choices(); track n) {
            <button (click)="accept(n)">{{ format(n, digits()) }}</button>
          }
        } @else {
          <span>{{ t.invalid }}</span>
        }
        <button (click)="text.set(null)">{{ t.cancel }}</button>
      </div>
    }`,
})
export class Amount {
  value = input.required<number>();
  digits = input(2);
  step = input(1);
  label = input.required<string>();
  placeholder = input<string>();
  changed = output<number>();
  t = de;
  format = format;
  text = signal<string | null>(null);
  parsed = computed(() => parseAmount(this.text() ?? '', this.digits()));
  invalid = computed(() => this.parsed() === null || this.parsed()! % this.step() !== 0);
  choices = computed(() => (this.parsed() === null ? [] : alternatives(this.parsed()!, this.step())));
  display = computed(() => this.text() ?? (this.value() ? format(this.value(), this.digits()) : ''));
  focus(event: FocusEvent) {
    const el = event.target as HTMLInputElement;
    if (this.text() === null) this.text.set(this.value() ? plain(this.value(), this.digits()) : '');
    el.value = this.text()!;
    el.select();
  }
  change(event: Event) {
    this.text.set((event.target as HTMLInputElement).value);
    if (!this.invalid()) this.changed.emit(this.parsed()!);
  }
  blur() {
    if (this.text() !== null && /^\d+[.,]$/.test(this.text()!) && this.digits()) {
      this.text.update((v) => v!.slice(0, -1));
      if (!this.invalid()) this.changed.emit(this.parsed()!);
    }
    if (!this.invalid()) this.text.set(null);
  }
  commit(e: Event) {
    if (!this.invalid()) (e.target as HTMLInputElement).blur();
  }
  cancel(e: Event) {
    this.text.set(null);
    (e.target as HTMLInputElement).blur();
  }
  accept(n: number) {
    this.text.set(null);
    this.changed.emit(n);
  }
}
