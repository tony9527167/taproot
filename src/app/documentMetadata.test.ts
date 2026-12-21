// @vitest-environment happy-dom
import { expect, it } from 'vitest';

import { updateDocumentMetadata } from './documentMetadata';

it('updates search and social metadata for the active page and language', () => {
  document.title = 'Taproot';
  document.head.innerHTML = '<meta name="description" content="old"><meta property="og:title" content="old">';

  updateDocumentMetadata('Assets - Taproot', 'Track assets privately.', 'zh-CN');

  expect(document.title).toBe('Assets - Taproot');
  expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Track assets privately.');
  expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe('Assets - Taproot');
  expect(document.head.querySelector('meta[property="og:description"]')?.getAttribute('content')).toBe('Track assets privately.');
  expect(document.head.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe('zh_CN');
  expect(document.head.querySelector('meta[property="og:locale:alternate"]')?.getAttribute('content')).toBe('en_US');
  expect(document.head.querySelector('meta[name="twitter:title"]')?.getAttribute('content')).toBe('Assets - Taproot');
  expect(document.head.querySelector('meta[name="twitter:description"]')?.getAttribute('content')).toBe('Track assets privately.');
  expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
});

it('updates the social locale when switching to Traditional Chinese', () => {
  updateDocumentMetadata('Assets - Taproot', 'Track assets privately.', 'zh-CN');

  updateDocumentMetadata('資產 - Taproot', '追蹤資產。', 'zh-TW');

  expect(document.title).toBe('資產 - Taproot');
  expect(document.head.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe('zh_TW');
  expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('追蹤資產。');
  expect(document.head.querySelectorAll('meta[property="og:locale"]')).toHaveLength(1);
});
