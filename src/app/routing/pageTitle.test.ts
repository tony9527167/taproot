// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { appName } from '../../configs';
import { messages } from '../../i18n/i18n';
import { formatPageTitle, pageLabelForRoute, titleKeyForRoute } from './pageTitle';
import { routes, type AppRoute } from './routing';

it('maps every route to a translated label', () => {
  for (const route of Object.values(routes)) {
    expect(typeof titleKeyForRoute(route)).toBe('string');

    for (const language of ['en', 'zh-CN', 'zh-TW'] as const) {
      expect(pageLabelForRoute(route as AppRoute, messages[language]).length).toBeGreaterThan(0);
    }
  }
});

it('formats the document title with the app name', () => {
  expect(formatPageTitle(messages.en.assets)).toBe(`${messages.en.assets} - ${appName}`);
  expect(formatPageTitle(messages['zh-CN'].settings)).toBe(`${messages['zh-CN'].settings} - ${appName}`);
});
