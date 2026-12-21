// cspell:ignore ICBC
// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import type { Asset } from '@/models/asset';
import type { Institution } from '@/models/institution';
import { InstitutionSettings } from './InstitutionSettings';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));
vi.mock('@/onlineMetadata/context', () => ({ useOnlineMetadata: () => ({ data: { institutions: onlineInstitutions }, cache: {} }) }));

const institution = { id: 'COMMUNITY', regionCode: 'US', displayName: 'Community bank', category: 'bank' as const };
const save = vi.fn().mockResolvedValue(true);
let container: HTMLDivElement;
let onlineInstitutions: Institution[] = [];

function draw(assets: Asset[] = []) {
  act(() => render(<InstitutionSettings institutions={[institution]} assets={assets} saving={false} onSave={save} onBack={() => {}} />, container));
}

beforeEach(() => {
  save.mockReset().mockResolvedValue(true);
  onlineInstitutions = [];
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

function escape() {
  act(() => {
    container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
  });
}

it('centers the region flag within the title line before the institution category', () => {
  const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('li button'));
  const customTitle = `${messages.en.institutionBank} - ${institution.displayName}`;
  const customRow = buttons.find((button) => button.querySelector('span > span')?.textContent === customTitle)!;
  const titleLine = customRow.querySelector('span > span > span')!;
  const flagSlot = titleLine.firstElementChild!;

  expect(titleLine.classList.contains('flex')).toBe(true);
  expect(titleLine.classList.contains('items-center')).toBe(true);
  expect(flagSlot.querySelector('img')?.getAttribute('src')).toBe('/flags/us.svg');
  expect(flagSlot.nextElementSibling?.textContent).toBe(customTitle);
  expect(titleLine.querySelector('svg')).toBeNull();
  expect(buttons.every((button) => button.querySelector('span > span > span img') !== null)).toBe(true);
});

it('spaces the description at least as far from the title as the flag is from its text', () => {
  act(() =>
    render(
      <InstitutionSettings
        institutions={[{ ...institution, description: 'Local banking services' }]}
        assets={[]}
        saving={false}
        onSave={save}
        onBack={() => {}}
      />,
      container
    )
  );

  const row = Array.from(container.querySelectorAll('li button')).find((button) => button.textContent?.includes(institution.displayName))!;
  const titleLine = row.querySelector('span > span > span')!;
  const description = Array.from(row.querySelectorAll('span')).find((span) => span.textContent === 'Local banking services' && span.classList.contains('mt-3'));

  expect(titleLine.classList.contains('gap-3')).toBe(true);
  expect(description).toBeDefined();
});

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

  expect(save.mock.lastCall![0][1]).toMatchObject({ id: expect.stringMatching(/^I[A-Z0-9]{15}$/), displayName: 'Private bank' });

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

it('selects an institution region by searching its code', async () => {
  await open(`${messages.en.institutionBank} - ${institution.displayName}`);

  const picker = container.querySelector<HTMLInputElement>('[role="combobox"]')!;
  await act(async () => {
    picker.focus();
    picker.value = 'HK';
    picker.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const option = container.querySelector<HTMLElement>('[role="option"]')!;
  expect(option.textContent?.trim()).toBe(new Intl.DisplayNames(['en'], { type: 'region' }).of('HK'));
  expect(option.querySelector('img')?.getAttribute('src')).toBe('/flags/hk.svg');
  await act(async () => option.click());
  await submit();

  expect(save).toHaveBeenLastCalledWith([{ ...institution, regionCode: 'HK' }]);
});

it('shows a decorative icon before every category option in the add modal', async () => {
  await click(messages.en.add);

  const category = Array.from(container.querySelectorAll<HTMLInputElement>('[role="combobox"]')).find((input) =>
    input.closest('label')?.textContent?.includes(messages.en.institutionCategory)
  )!;

  act(() => category.focus());

  const options = container.querySelectorAll('[role="option"]');
  expect(options).toHaveLength(6);

  for (const option of options) {
    expect(option.firstElementChild?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(option.lastElementChild?.textContent?.trim()).not.toBe('');
  }
});

it('groups custom, online, and built-in institutions in priority order and keeps online details read-only', async () => {
  onlineInstitutions = [
    { ...institution, displayName: 'Shadowed online bank' },
    { id: 'ONLINE_BANK', regionCode: 'HK', displayName: 'Remote bank', category: 'bank' },
  ];
  draw();

  expect(Array.from(container.querySelectorAll('section h3')).map((heading) => heading.textContent)).toEqual([
    messages.en.customRate,
    messages.en.online,
    messages.en.builtinTypes,
  ]);
  expect(container.textContent).not.toContain('Shadowed online bank');

  await open(`${messages.en.institutionBank} - Remote bank`);

  expect(container.querySelector('dialog')?.textContent).toContain(messages.en.metadataReadOnly);
  expect(container.querySelector('fieldset')).toBeNull();
  expect(container.querySelector('button[type="submit"]')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

it('titles the dialog by mode: Add, Edit, singular metadata name when read-only, and Delete', async () => {
  const title = () => container.querySelector('dialog h3')?.textContent;

  await click(messages.en.add);
  expect(title()).toBe(messages.en.add);
  escape();

  await open(`${messages.en.institutionBank} - ${institution.displayName}`);
  expect(title()).toBe(messages.en.edit);
  await click(messages.en.delete);
  expect(title()).toBe(messages.en.delete);
  escape();
  escape();

  await open(`${messages.en.institutionBank} - ICBC`);
  expect(title()).toBe(messages.en.financialInstitution);
});

it('prevents duplicate saves and keeps an unsaved draft open while saving', async () => {
  let resolveSave!: (saved: boolean) => void;
  save.mockImplementationOnce(
    () =>
      new Promise<boolean>((resolve) => {
        resolveSave = resolve;
      })
  );
  await click(messages.en.add);
  name('Pending bank');
  await submit();
  await submit();

  expect(save).toHaveBeenCalledTimes(1);
  expect(container.querySelector('fieldset')?.disabled).toBe(true);

  await act(async () => {
    resolveSave(true);
  });

  expect(container.querySelector('dialog')).toBeNull();
});
