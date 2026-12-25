// Bốn nút tua và phím mũi tên, dùng chung cho màn hình giải và phân tích.
import { vi } from '../i18n/vi';

export type StepName = 'first' | 'back' | 'next' | 'last';
const NAMES: StepName[] = ['first', 'back', 'next', 'last'];
const KEYS: Record<string, StepName> = { ArrowLeft: 'back', ArrowRight: 'next', Home: 'first', End: 'last' };

export const stepperHtml = (label: string) => `<div class="steps" role="group" aria-label="${label}">
  ${NAMES.map((name) => `<button type="button" class="button" data-step="${name}">${vi.stepper[name]}</button>`).join('')}
</div>`;

export function moveStep(name: StepName, step: number, count: number): number {
  return { first: 0, back: Math.max(0, step - 1), next: Math.min(count, step + 1), last: count }[name];
}

export function setStepper(host: HTMLElement, step: number, count: number, busy = false): void {
  host.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((button) => {
    const back = button.dataset.step === 'first' || button.dataset.step === 'back';
    button.disabled = busy || (back ? step === 0 : step >= count);
  });
}

export function listenStepper(host: HTMLElement, go: (name: StepName) => void, signal: AbortSignal): void {
  host.querySelector('.steps')!.addEventListener('click', (event) => {
    const name = (event.target as HTMLElement).dataset.step as StepName | undefined;
    if (name) go(name);
  });
  document.addEventListener(
    'keydown',
    (event) => {
      const name = KEYS[event.key];
      if (!name || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if ((event.target as Element).closest('select, input, textarea, dialog, .board')) return;
      event.preventDefault();
      go(name);
    },
    { signal },
  );
}
