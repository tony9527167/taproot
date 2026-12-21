// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import type { Asset } from '@/models/asset';
import type { CustomUnitType } from '@/models/customUnitType';
import { UnitTypeSettings } from './UnitTypeSettings';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

const unit = { id: 'BARREL' as const, displayName: 'Barrel', displayDescription: '', displayGroupRawValue: 'tangible' as const };
const save = vi.fn().mockResolvedValue(true);
let container: HTMLDivElement;

function draw(assets: Asset[] = [], units: readonly CustomUnitType[] = [unit]) {
  act(() => render(<UnitTypeSettings unitTypes={units} assets={assets} assetTypes={[]} saving={false} onSave={save} onBack={() => {}} />, container));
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
  await open(unit.displayName);
  name('Oil barrel');
  save.mockResolvedValueOnce(false);

  await submit();

  expect(container.querySelector('[role="alert"]')!.textContent).toContain(messages.en.metadataSaveFailed);
  expect(container.querySelector<HTMLInputElement>('dialog input')!.value).toBe('Oil barrel');

  await submit();

  expect(save).toHaveBeenLastCalledWith([{ ...unit, displayName: 'Oil barrel' }]);
  expect(container.querySelector('dialog')).toBeNull();
});

it('creates a stable custom identity and opens built-ins read-only', async () => {
  await click(messages.en.add);
  expect(container.querySelectorAll('dialog input')).toHaveLength(1);
  expect(container.querySelector('dialog dt')?.textContent).not.toBe('ID');

  name('Crate');
  save.mockResolvedValueOnce(false);
  await submit();

  const generatedId = save.mock.lastCall![0][1].id;
  name('Wooden crate');
  await submit();

  expect(save.mock.lastCall![0][1].id).toBe(generatedId);

  expect(save.mock.lastCall![0][1]).toMatchObject({ id: expect.stringMatching(/^[A-Z][A-Z0-9_]{0,15}$/), displayName: 'Wooden crate' });

  await open('Unit');

  expect(container.querySelector('form')).toBeNull();
  expect(container.querySelector('button[type="submit"]')).toBeNull();
});

it('requires confirmation for deletion and blocks deletion while referenced', async () => {
  await open(unit.displayName);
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
      unitType: unit.id,
      symbol: '',
      note: '',
    },
  ]);
  await open(unit.displayName);

  expect(Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.delete)!.disabled).toBe(true);
});

it('groups custom units before built-in units', () => {
  const sections = Array.from(container.querySelectorAll('section'));

  expect(sections.map((section) => section.querySelector('h3')?.textContent)).toEqual([messages.en.customRate, messages.en.builtinTypes]);
  expect(sections[0].querySelectorAll('li')).toHaveLength(1);
  expect(sections[0].textContent).toContain(unit.displayName);
  expect(sections[1].textContent).toContain('Unit');
  expect(sections[1].textContent).not.toContain(unit.displayName);
});

it('hides the custom group when no custom units exist', () => {
  draw([], []);

  expect(Array.from(container.querySelectorAll('section h3')).map((heading) => heading.textContent)).toEqual([messages.en.builtinTypes]);
});

it('filters groups and shows the empty search result', () => {
  function search(query: string) {
    act(() => {
      const input = container.querySelector<HTMLInputElement>('input[type="search"]')!;
      input.value = query;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  search('Barrel');

  expect(Array.from(container.querySelectorAll('section h3')).map((heading) => heading.textContent)).toEqual([messages.en.customRate]);
  expect(container.querySelectorAll('li')).toHaveLength(1);

  search('no matching unit');

  expect(container.querySelector('section')).toBeNull();
  expect(container.querySelector('[role="status"]')?.textContent).toBe(messages.en.noUnitsFound);
});
