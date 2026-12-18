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
