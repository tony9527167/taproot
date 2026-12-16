// cspell:ignore ICBC
// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { InstitutionSettings } from './InstitutionSettings';
import { messages } from '../i18n';
import type { Asset } from '../models/asset';

vi.mock('../language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

const institution = { id: 'custom:community', regionCode: 'US', displayName: 'Community bank', category: 'bank' as const };
const save = vi.fn().mockResolvedValue(true);
let container: HTMLDivElement;

function draw(assets: Asset[] = []) {
  act(() => render(<InstitutionSettings institutions={[institution]} assets={assets} saving={false} onSave={save} onBack={() => {}} />, container));
}

beforeEach(() => {
  save.mockReset().mockResolvedValue(true);
  container = document.createElement('div');
  document.body.append(container);
  draw();
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

async function click(label: string) {
  await act(async () => {
    Array.from((container.querySelector('dialog') ?? container).querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === label)!
      .click();
  });
}

async function open(name: string) {
  await act(async () => {
    Array.from(container.querySelectorAll<HTMLButtonElement>('li button'))
      .find((button) => button.querySelector('span > span')?.textContent === name)!
      .click();
  });
}

function name(value: string) {
  act(() => {
    const input = container.querySelector<HTMLInputElement>('dialog input')!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

it('keeps the failed draft retryable and preserves identity on rename', async () => {
  await open(`${messages.en.institutionBank} - ${institution.displayName}`);
  name('Local credit union');
  save.mockResolvedValueOnce(false);

  await submit();

  expect(container.querySelector('[role="alert"]')!.textContent).toContain(messages.en.metadataSaveFailed);
  expect(container.querySelector<HTMLInputElement>('dialog input')!.value).toBe('Local credit union');

  await submit();

  expect(save).toHaveBeenLastCalledWith([{ ...institution, displayName: 'Local credit union' }]);
  expect(container.querySelector('dialog')).toBeNull();
});

it('creates a stable custom identity and opens built-ins read-only', async () => {
  await click(messages.en.add);
  name('Private bank');
  await submit();

  expect(save.mock.lastCall![0][1]).toMatchObject({ id: expect.stringMatching(/^custom:/), displayName: 'Private bank' });

  await open(`${messages.en.institutionBank} - ICBC`);

  expect(container.querySelector('dl')?.textContent).toContain('ICBC');
  expect(container.querySelector('fieldset')).toBeNull();
  expect(container.querySelector('button[type="submit"]')).toBeNull();
});

it('requires confirmation for deletion and blocks deletion while referenced', async () => {
  await open(`${messages.en.institutionBank} - ${institution.displayName}`);
  await click(messages.en.delete);

  expect(save).not.toHaveBeenCalled();

  await click(messages.en.confirm);

  expect(save).toHaveBeenLastCalledWith([]);

  draw([
    {
      id: 'asset',
      type: 'cash',
      currency: 'USD',
      currencyScale: 2,
      value: 100n,
      quantity: 1n,
      quantityScale: 0,
      unitType: 'unit',
      symbol: '',
      note: '',
      institution,
    },
  ]);
  await open(`${messages.en.institutionBank} - ${institution.displayName}`);

  expect(Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.delete)!.disabled).toBe(true);
});
