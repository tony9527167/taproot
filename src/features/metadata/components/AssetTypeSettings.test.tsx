// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import type { Asset } from '@/models/asset';
import { AssetTypeSettings } from './AssetTypeSettings';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

const type = {
  id: 'LOAN' as const,
  displayGroupRawValue: 'other' as const,
  displayName: 'Private loan',
  displayDescription: 'For family',
  defaultUnitType: 'percent' as const,
};
const save = vi.fn().mockResolvedValue(true);
let container: HTMLDivElement;

function draw(assets: Asset[] = []) {
  act(() => render(<AssetTypeSettings types={[type]} assets={assets} saving={false} saveError="" onSave={save} onBack={() => {}} />, container));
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

async function clickRow(label: string) {
  await act(async () => {
    Array.from(container.querySelectorAll('li button'))
      .find((button) => button.querySelector('span > span')?.textContent === label)!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

function field(label: string, value: string) {
  act(() => {
    const input = Array.from(container.querySelectorAll('label'))
      .find((element) => element.textContent?.trim() === label)!
      .querySelector('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

it('shows a decorative leading icon for every built-in and custom asset type', () => {
  const rows = Array.from(container.querySelectorAll('li button'));

  expect(rows).toHaveLength(11);

  for (const row of rows) {
    expect(row.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    expect(row.firstElementChild?.querySelector('svg')?.getAttribute('width')).toBe('20');
    expect(row.querySelectorAll('svg')).toHaveLength(2);
  }
});

it('adds a custom type in a modal with a generated stable ID', async () => {
  await click(messages.en.add);
  expect(container.querySelector('form dt')?.textContent).toBe('ID');
  expect(container.querySelector('form dl input')).toBeNull();
  expect(Array.from(container.querySelectorAll('form label')).some((label) => label.textContent?.trim() === 'ID')).toBe(false);

  field(messages.en.metadataName, 'Venture investment');
  save.mockResolvedValueOnce(false);
  await submit();

  const generatedId = save.mock.lastCall![0][1].id;
  expect(container.querySelector('form dd')?.textContent).toBe(generatedId);
  field(messages.en.metadataName, 'Venture investment');
  await submit();

  expect(save.mock.lastCall![0][1].id).toBe(generatedId);

  expect(save.mock.lastCall![0][1]).toMatchObject({
    id: expect.stringMatching(/^[A-Z][A-Z0-9_]{0,15}$/),
    displayName: 'Venture investment',
    defaultUnitType: 'unit',
  });
  expect(container.querySelector('dialog')).toBeNull();
});

it('renames without changing ID or losing the default unit and keeps failed drafts', async () => {
  await clickRow('Private loan');
  field(messages.en.metadataName, 'Family loan');
  save.mockResolvedValueOnce(false);
  await submit();

  expect(container.querySelector('[role="alert"]')!.textContent).toContain(messages.en.assetTypeSaveFailed);
  expect(container.querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe('Family loan');

  await submit();

  expect(save).toHaveBeenLastCalledWith([{ ...type, displayName: 'Family loan' }]);
});

it('blocks deletion when a type is referenced', async () => {
  draw([
    { id: 'asset', type: type.id, currency: 'USD', currencyScale: 2, value: 100n, quantity: 1n, quantityScale: 0, unitType: 'unit', symbol: '', note: '' },
  ]);
  await clickRow('Private loan');

  expect(Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.delete)!.disabled).toBe(true);
  expect(container.textContent).toContain(messages.en.assetTypeInUse.replace('{count}', '1'));
  expect(save).not.toHaveBeenCalled();
});

it('confirms deletion and preserves edits when cancellation returns to the form', async () => {
  await clickRow('Private loan');
  field(messages.en.metadataName, 'Draft name');
  await click(messages.en.delete);
  await click(messages.en.cancel);

  expect(container.querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe('Draft name');
  expect(save).not.toHaveBeenCalled();

  await click(messages.en.delete);
  await click(messages.en.delete);

  expect(save).toHaveBeenCalledWith([]);
});

it('opens built-ins as read-only and searches both language names', async () => {
  const input = container.querySelector<HTMLInputElement>('input[type="search"]')!;
  act(() => {
    input.value = '房产';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  expect(container.querySelectorAll('li')).toHaveLength(1);

  await clickRow(messages.en.realEstate);

  expect(container.querySelector('form')).toBeNull();
  expect(container.querySelector('dialog')!.textContent).toContain(messages.en.builtInMetadataReadOnly);
  expect(save).not.toHaveBeenCalled();
});
