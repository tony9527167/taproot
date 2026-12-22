// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import { HistoryCard } from './HistoryCard';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en }) }));

it('provides hover details for every snapshot point', () => {
  const container = document.createElement('div');
  const at = Date.now();

  try {
    act(() =>
      render(
        <HistoryCard
          snapshots={[
            { at: at - 1000, total: '1234.56', currency: 'USD' },
            { at, total: '2345.67', currency: 'USD' },
          ]}
          currency="USD"
          total="2345.67"
          saving={false}
          onCapture={async () => true}
        />,
        container
      )
    );

    const titles = container.querySelectorAll('svg rect title');
    expect(titles).toHaveLength(2);
    expect(titles[0].textContent).toContain('1,234.56 USD');
    expect(titles[1].textContent).toContain('2,345.67 USD');
    expect(container.querySelectorAll('svg[aria-hidden] > g > circle')).toHaveLength(2);
  } finally {
    act(() => render(null, container));
  }
});
