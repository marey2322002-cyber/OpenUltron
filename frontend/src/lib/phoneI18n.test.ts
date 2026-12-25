import { describe, expect, it } from 'vitest';
import { isArabic, isHindi } from './language';
import {
  applyUiDirection,
  dirOf,
  greetingText,
  hasArabicScript,
  isRtl,
  phoneStrings,
  resolveSpeechLang,
} from './phoneI18n';

describe('phoneI18n: Arabic RTL and English LTR', () => {
  it('maps English to LTR and Arabic to RTL', () => {
    expect(isRtl('en')).toBe(false);
    expect(dirOf('en')).toBe('ltr');
    expect(isRtl('ar')).toBe(true);
    expect(dirOf('ar')).toBe('rtl');
  });

  it('applies document-level lang and dir attributes', () => {
    const bodyAttrs = new Map<string, string>();
    const doc = {
      documentElement: { lang: 'en', dir: 'ltr' },
      body: { setAttribute: (k: string, v: string) => bodyAttrs.set(k, v) },
    };
    const prev = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = doc;
    try {
      applyUiDirection('ar');
      expect(doc.documentElement.lang).toBe('ar');
      expect(doc.documentElement.dir).toBe('rtl');
      expect(bodyAttrs.get('dir')).toBe('rtl');

      applyUiDirection('en');
      expect(doc.documentElement.lang).toBe('en');
      expect(doc.documentElement.dir).toBe('ltr');
      expect(bodyAttrs.get('dir')).toBe('ltr');
    } finally {
      (globalThis as { document?: unknown }).document = prev;
    }
  });

  it('provides complete English and Arabic string tables with matching keys and non-empty values', () => {
    const en = phoneStrings('en');
    const ar = phoneStrings('ar');
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(ar.settingsTitles).sort()).toEqual(Object.keys(en.settingsTitles).sort());
    expect(Object.keys(ar.looks).sort()).toEqual(Object.keys(en.looks).sort());
    expect(Object.keys(ar.signInNotes).sort()).toEqual(Object.keys(en.signInNotes).sort());
    expect(ar.ideas.length).toBe(en.ideas.length);
    expect(ar.visionAsks.length).toBe(en.visionAsks.length);
    expect(ar.helpItems.length).toBe(en.helpItems.length);
    expect(ar.brand).toBe('ألترون');
    expect(en.brand).toBe('ULTRON');

    for (const [k, v] of Object.entries(ar)) {
      if (typeof v === 'string') {
        expect(v.trim().length, `AR.${k} should not be empty`).toBeGreaterThan(0);
      }
    }
    for (const [k, v] of Object.entries(en)) {
      if (typeof v === 'string') {
        expect(v.trim().length, `EN.${k} should not be empty`).toBeGreaterThan(0);
      }
    }
  });

  it('formats time-of-day greetings in both English and Arabic', () => {
    expect(greetingText('Ali', 'en', 9)).toBe('Good morning, Ali');
    expect(greetingText('Ali', 'en', 15)).toBe('Good afternoon, Ali');
    expect(greetingText('علي', 'ar', 9)).toBe('صباح الخير، علي');
    expect(greetingText('علي', 'ar', 19)).toBe('مساء الخير، علي');
  });
});

describe('Language separation: UI vs Voice Recognition vs Speech Output', () => {
  it('detects Arabic script accurately', () => {
    expect(hasArabicScript('مرحباً كيف حالك اليوم')).toBe(true);
    expect(isArabic('مرحباً كيف حالك اليوم')).toBe(true);
    expect(hasArabicScript('Hello world')).toBe(false);
    expect(isArabic('Good morning, sir')).toBe(false);
    expect(isArabic('12:45')).toBe(false);
  });

  it('resolves speech output language independently of interface language', () => {
    // Auto mode: matches Arabic script even when recognition language is English
    expect(resolveSpeechLang('مرحباً بك في ألترون', 'en-US', 'auto', isHindi)).toBe('ar-SA');
    // Auto mode: preserves Egyptian Arabic dialect when recognition is ar-EG
    expect(resolveSpeechLang('أهلاً بك يا صديقي', 'ar-EG', 'auto', isHindi)).toBe('ar-EG');
    // Auto mode: matches Hindi script when recognition is English
    expect(resolveSpeechLang('आज मौसम अच्छा है', 'en-IN', 'auto', isHindi)).toBe('hi-IN');
    // Auto mode: falls back to recognition language for Latin replies
    expect(resolveSpeechLang('Everything is ready.', 'en-GB', 'auto', isHindi)).toBe('en-GB');
    // Explicit speech output override wins regardless of recognition language
    expect(resolveSpeechLang('Everything is ready.', 'ar-SA', 'en-US', isHindi)).toBe('en-US');
    expect(resolveSpeechLang('مرحباً', 'en-IN', 'ar-EG', isHindi)).toBe('ar-EG');
  });
});
