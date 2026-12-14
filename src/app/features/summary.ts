import { Component, input, output } from '@angular/core';
import { TillStore } from '../state/till-store';
import { de } from '../i18n/de';
import { Amount } from './amount';
import { Reset } from './reset';
import { Icon } from './icon';
import { format } from '../domain/money';
@Component({
  selector: 'tt-summary',
  imports: [Amount, Reset, Icon],
  template: `
    @let s = store(); @let d = s.draft(); @let v = s.totals(); @let digits = s.currency().minorDigits;
    <section class="summary panel">
      <dl>
        <div class="columns">
          <dt></dt>
          <dd>{{ t.actual }}</dd>
          <dd>{{ t.target }}</dd>
        </div>
        <div>
          <dt>{{ t.other }}</dt>
          <dd>{{ format(v.other, digits) }}</dd>
        </div>
        <div>
          <dt>{{ t.gross }}</dt>
          <dd>{{ format(v.gross, digits) }}</dd>
        </div>
        <div>
          <dt>{{ t.net }}</dt>
          <dd>{{ format(v.net, digits) }}</dd>
        </div>
        <div class="expected">
          <dt>{{ t.total }}</dt>
          <dd>{{ format(v.actual, digits) }}</dd>
          <dd>
            <tt-amount
              [label]="t.expected"
              [placeholder]="t.expected"
              [value]="d.expected"
              [digits]="digits"
              (changed)="s.edit({ expected: $event })"
            />
          </dd>
        </div>
        <div class="difference">
          <dt>{{ t.difference }} =</dt>
          <dd aria-live="polite">{{ v.difference > 0 ? '+' : '' }}{{ format(v.difference, digits) }}</dd>
        </div>
      </dl>
    </section>
    <section class="panel stock">
      <h2>{{ t.settings }}</h2>
      <div>
        <div class="float">
          <span>{{ t.float }}</span>
          <tt-amount
            [label]="t.float"
            [placeholder]="t.float"
            [value]="d.float"
            [digits]="digits"
            (changed)="s.edit({ float: $event })"
          />
        </div>
        <tt-reset (confirm)="confirm.emit()" (reset)="reset.emit()" />
      </div>
    </section>
  `,
})
export class Summary {
  store = input.required<TillStore>();
  confirm = output<void>();
  reset = output<void>();
  t = de;
  format = format;
}
