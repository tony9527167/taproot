// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import { AssetTypeSettings } from './AssetTypeSettings';
import { UnitTypeSettings } from './UnitTypeSettings';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));
vi.mock('@/onlineMetadata/context', () => ({
  useOnlineMetadata: () => ({
    cache: {},
    data: {
      assetTypes: [{ id: 'REMOTE_ASSET', displayName: 'Online asset', description: '', group: 'other', unit: 'unit' }],
      unitTypes: [{ id: 'REMOTE_UNIT', displayName: 'Online unit', description: '', group: 'tangible' }],
    },
  }),
}));

const entry = { id: 'EXAMPLE', displayName: 'Example', description: 'Original description', group: 'other' as const };
const save = vi.fn().mockResolvedValue(true);
let container: HTMLDivElement;

beforeEach(() => {
  save.mockReset().mockResolvedValue(true);
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

async function click(label: string) {
  await act(async () => {
    const buttons = (container.querySelector('dialog') ?? container).querySelectorAll<HTMLButtonElement>('button');
    Array.from(buttons)
      .find((button) => button.textContent?.trim() === label)!
      .click();
  });
}

function changeName(value: string) {
  act(() => {
    const input = container.querySelector<HTMLInputElement>('dialog input[type="text"]')!;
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

describe.each(['asset', 'unit'] as const)('shared %s type editing', (kind) => {
  function draw() {
    act(() =>
      render(
        kind === 'asset' ? (
          <AssetTypeSettings types={[{ ...entry, unit: 'unit' }]} assets={[]} saving={false} saveError="" onSave={save} onBack={() => {}} />
        ) : (
          <UnitTypeSettings unitTypes={[entry]} assets={[]} assetTypes={[]} saving={false} onSave={save} onBack={() => {}} />
        ),
        container
      )
    );
  }

  it('blocks repeated submission and dismissal while persistence is pending', async () => {
    let finish: (success: boolean) => void = () => {};
    save.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        finish = resolve;
      })
    );
    draw();
    await click(entry.displayName);
    changeName('Updated example');
    await submit();
    await submit();
    escape();

    expect(save).toHaveBeenCalledTimes(1);
    expect(container.querySelector('dialog')).not.toBeNull();
    expect(container.querySelector<HTMLFieldSetElement>('fieldset')!.disabled).toBe(true);

    await act(async () => {
      finish(true);
    });

    expect(container.querySelector('dialog')).toBeNull();
    expect(container.querySelector('[role="status"]')?.textContent).toBe(messages.en.metadataSaved);
  });

  it('keeps draft changes when Escape cancels deletion and restores focus after closing', async () => {
    draw();
    const row = Array.from(container.querySelectorAll<HTMLButtonElement>('li button')).find((button) => button.textContent?.includes(entry.displayName))!;
    row.focus();
    await click(entry.displayName);
    changeName('Draft example');
    await click(messages.en.delete);
    escape();

    expect(container.querySelector<HTMLInputElement>('dialog input[type="text"]')?.value).toBe('Draft example');
    expect(save).not.toHaveBeenCalled();

    escape();

    expect(container.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  it('returns failed deletions to a retryable draft without losing fields', async () => {
    draw();
    await click(entry.displayName);
    changeName('Draft example');
    await click(messages.en.delete);
    save.mockRejectedValueOnce(new Error('Storage unavailable'));
    await click(kind === 'asset' ? messages.en.delete : messages.en.confirm);

    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(container.querySelector<HTMLInputElement>('dialog input[type="text"]')?.value).toBe('Draft example');
    expect(container.querySelector<HTMLTextAreaElement>('dialog textarea')?.value).toBe(entry.description);

    await submit();

    expect(save.mock.lastCall![0][0]).toMatchObject({ ...entry, displayName: 'Draft example' });
    expect(container.querySelector('dialog')).toBeNull();
  });

  it('rejects blank names without saving', async () => {
    draw();
    await click(entry.displayName);
    changeName('   ');
    await submit();

    expect(save).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      kind === 'asset' ? messages.en.assetTypeNameRequired : messages.en.metadataNameRequired
    );
  });

  it('opens online entries read-only and never saves them', async () => {
    draw();
    await click(kind === 'asset' ? 'Online asset' : 'Online unit');

    expect(container.querySelector('dialog dl')?.textContent).toContain(kind === 'asset' ? 'REMOTE_ASSET' : 'REMOTE_UNIT');
    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('button[type="submit"]')).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it('titles the dialog by mode: Add, Edit, singular type name when read-only, and Delete', async () => {
    const singular = kind === 'asset' ? messages.en.assetType : messages.en.unitType;
    const dialogTitle = () => container.querySelector('dialog h3')?.textContent;

    draw();
    await click(messages.en.add);
    expect(dialogTitle()).toBe(messages.en.add);
    escape();

    await click(entry.displayName);
    expect(dialogTitle()).toBe(messages.en.edit);
    await click(messages.en.delete);
    expect(dialogTitle()).toBe(messages.en.delete);
    escape();
    escape();

    await click(kind === 'asset' ? 'Online asset' : 'Online unit');
    expect(dialogTitle()).toBe(singular);
  });
});
