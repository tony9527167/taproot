import type { Language } from '../i18n/i18n';

const openGraphLocales: Record<Language, string> = {
  en: 'en_US',
  'zh-CN': 'zh_CN',
  'zh-TW': 'zh_TW',
};

const alternateOpenGraphLocales: Record<Language, string> = {
  en: 'zh_CN',
  'zh-CN': 'en_US',
  'zh-TW': 'en_US',
};

function setMetaContent(attribute: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }

  element.setAttribute('content', content);
}

export function updateDocumentMetadata(title: string, description: string, language: Language): void {
  document.title = title;

  setMetaContent('name', 'description', description);
  setMetaContent('property', 'og:title', title);
  setMetaContent('property', 'og:description', description);
  setMetaContent('property', 'og:locale', openGraphLocales[language]);
  setMetaContent('property', 'og:locale:alternate', alternateOpenGraphLocales[language]);
  setMetaContent('name', 'twitter:title', title);
  setMetaContent('name', 'twitter:description', description);
}
