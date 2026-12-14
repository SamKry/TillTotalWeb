import { Component, input } from '@angular/core';
const paths = {
  summary: 'M2 3v18h20M3 15l5-6 5 5 8-9m-6 0h6v6',
  settings:
    'M10 2h4l.6 2.5 2 .9 2.3-1.2 2.8 3-1.3 2.2.8 2 2.1.6-.4 3.2-2.4.2-1.2 2.1.5 2.2-3.1 1.7-1.7-1.6-2.1.4L11 22l-3.2-.9-.2-2.4-1.8-1.4-2.2.4L2 14.5l1.7-1.8-.1-2L2 9l1.8-3.2 2.3.4L8 4.8z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  down: 'M6 9l6 6 6-6',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  chevron: 'M9 5l7 7-7 7',
  check: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M8 12l3 3 5-6',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
};
@Component({
  selector: 'tt-icon',
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    @let icon = name();
    @switch (icon) {
      @case ('coins') {
        <circle cx="12" cy="12" r="11" fill="currentColor" stroke="none" />
        <path
          d="M15.5 8.5C15 5.6 8.5 5.7 8.5 9S15.5 11 15.5 14.6S8.5 18.3 8.5 15 M12 4.7v14.6"
          stroke="var(--canvas)"
          stroke-width="1.6"
        />
      }
      @case ('other') {
        <circle cx="12" cy="12" r="11" fill="currentColor" stroke="none" />
        <path [attr.d]="paths.plus" stroke="var(--canvas)" />
      }
      @case ('notes') {
        <rect x="0" y="4" width="24" height="16" rx="2" fill="currentColor" stroke="none" />
        <path d="M7 6h10v12H7z M3 6v12M21 6v12" stroke="var(--canvas)" stroke-width="1.2" />
        <circle cx="12" cy="12" r="3.1" stroke="var(--canvas)" stroke-width="1.4" />
      }
      @case ('rolls') {
        <g fill="currentColor" stroke="none">
          <ellipse cx="12" cy="5" rx="9" ry="4" />
          <path d="M3 8q9 6 18 0v5q-9 6-18 0zM3 15q9 6 18 0v4q-9 7-18 0z" />
        </g>
      }
      @default {
        <path [attr.d]="paths[icon]" />
      }
    }
  </svg>`,
})
export class Icon {
  name = input.required<keyof typeof paths | 'coins' | 'notes' | 'other' | 'rolls'>();
  paths = paths;
}
