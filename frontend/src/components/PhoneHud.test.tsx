import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@tauri-apps/api/app', () => ({ onBackButtonPress: vi.fn(async () => ({ unregister: vi.fn() })) }));
vi.mock('@tauri-apps/api/core', () => ({
  Channel: class {
    onmessage = (_: unknown) => {};
  },
  invoke: async () => ({ state: 'ready', done: 1, lowMemory: false }),
}));
vi.mock('./VisionMode', () => ({ visionFrame: { grab: () => null } }));

import { PhoneHud, type Sheet } from './PhoneHud';
import { OtherAi, PhoneLinkSettings, PhoneScan } from './PhoneLink';
import { PhoneSettings, WhatsNew, type SettingsPage } from './PhoneSettings';
import { PhoneSetup } from './PhoneSetup';
import { UpdateRow, UpdateSheet } from './PhoneUpdate';
import { PhoneVision } from './PhoneVision';
import { loadLink } from '../lib/phone';
import { NOTES } from '../lib/releaseNotes';
import type { Settings } from '../pages/UltronPage';

type Props = Parameters<typeof PhoneHud>[0];

function renderHud(overrides: Partial<Props> = {}): string {
  return renderToStaticMarkup(
    <PhoneHud
      phase="idle"
      linked={false}
      local={false}
      uiLang="en"
      onUiLang={vi.fn()}
      brainLabel="NVIDIA"
      log={[]}
      heard=""
      callMe="sir"
      look="orb"
      waking={false}
      update={false}
      vision={false}
      pilot={false}
      pilotCard={null}
      onPilot={vi.fn()}
      onPilotCard={vi.fn()}
      draft=""
      orb={<div className="mock-orb" />}
      activity={<p>Activity feed</p>}
      pc={<p>PC vitals</p>}
      sheet={null}
      onSheet={vi.fn()}
      onLook={vi.fn()}
      onVision={vi.fn()}
      onSettings={vi.fn()}
      onCore={vi.fn()}
      onDraft={vi.fn()}
      onAsk={vi.fn()}
      onNewChat={vi.fn()}
      {...overrides}
    />,
  ).replace(/<style>.*?<\/style>/gs, '');
}

describe('PhoneHud UI/UX, Navigation, Dashboard, Chat & RTL/LTR', () => {
  it('renders English LTR layout with bottom navigation and quick language toggle', () => {
    const html = renderHud({ uiLang: 'en' });
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('lang="en"');
    expect(html).toContain('ULTRON');
    expect(html).toContain('عربي');
    for (const nav of ['Core', 'Chat', 'Dashboard', 'Settings']) {
      expect(html).toContain(nav);
    }
  });

  it('renders complete Arabic RTL layout when uiLang is ar', () => {
    const html = renderHud({ uiLang: 'ar' });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('lang="ar"');
    expect(html).toContain('ألترون');
    expect(html).toContain('>EN<');
    for (const nav of ['الرئيسية', 'المحادثة', 'لوحة التحكم', 'الإعدادات']) {
      expect(html).toContain(nav);
    }
    expect(html).toContain('اضغط على النواة للتحدث');
  });

  it('renders redesigned Chat view with message bubbles, new chat action, and live dock', () => {
    const log: Props['log'] = [
      { role: 'user', text: 'Hello Ultron' },
      { role: 'ultron', text: 'Good evening, sir.' },
    ];
    const htmlEn = renderHud({ sheet: 'chat' as Sheet, log, uiLang: 'en' });
    expect(htmlEn).toContain('Hello Ultron');
    expect(htmlEn).toContain('Good evening, sir.');
    expect(htmlEn).toContain('New chat');
    expect(htmlEn).toContain('id="ph-input"'); // dock stays accessible while chatting

    const htmlAr = renderHud({ sheet: 'chat' as Sheet, log, uiLang: 'ar' });
    expect(htmlAr).toContain('محادثة جديدة');
    expect(htmlAr).toContain('أنت');
  });

  it('renders redesigned Dashboard with status cards, quick controls, PC vitals, and activity', () => {
    const htmlEn = renderHud({ sheet: 'dashboard', linked: true, pilot: true, uiLang: 'en' });
    for (const label of ['System Status', 'Quick Controls', 'PC Vitals', 'Recent Activity', 'NVIDIA', 'Active']) {
      expect(htmlEn).toContain(label);
    }

    const htmlAr = renderHud({ sheet: 'dashboard', linked: true, pilot: true, uiLang: 'ar' });
    for (const label of ['حالة النظام', 'تحكم سريع', 'مؤشرات الحاسوب', 'النشاط الأخير', 'نشط']) {
      expect(htmlAr).toContain(label);
    }
  });

  it('renders localized Pilot dialog in both English and Arabic', () => {
    const enPilot = renderHud({ pilotCard: 'off', uiLang: 'en' });
    expect(enPilot).toContain('Open Android settings');
    expect(enPilot).toContain('Ultron Pilot');

    const arPilot = renderHud({ pilotCard: 'off', uiLang: 'ar' });
    expect(arPilot).toContain('فتح إعدادات أندرويد');
    expect(arPilot).toContain('Ultron Pilot');
  });

  it('renders all Android screens, subpages, and modals in both English (LTR) and Arabic (RTL)', () => {
    const baseSettings: Settings = {
      uiLang: 'en',
      accent: 'ultron',
      ears: 'browser',
      lang: 'en-IN',
      speechLang: 'auto',
      engine: 'ultron',
      browserVoice: '',
      kokoroVoice: 'bm_george',
      model: 'ultron-free',
      replyStyle: 'short',
      rate: 1.0,
      wakeWord: false,
      bargeIn: false,
      autoListen: false,
      sensitivity: 3,
      pauseMs: 900,
      callMe: 'sir',
      creator: '',
      orb: 'neural',
      look: 'orb',
    };
    const allSettingsPages: SettingsPage[] = [
      'menu',
      'ai',
      'gemma',
      'other',
      'pc',
      'voice',
      'talk',
      'look',
      'support',
      'about',
      'help',
      'notes',
    ];
    const updateState = {
      mine: '1.0.6',
      update: { version: '1.0.7', mb: 42, url: 'https://example.com/a.apk', sha256: '00', news: ['Faster replies'] },
      step: 'found' as const,
      percent: 50,
      error: '',
      open: true,
      close: vi.fn(),
      go: vi.fn(),
      show: vi.fn(),
      check: vi.fn(),
    };
    const link = { ...loadLink(), standalone: false, address: 'https://pc.tail1.ts.net', key: 'k' };

    for (const uiLang of ['en', 'ar'] as const) {
      const expectedDir = uiLang === 'ar' ? 'dir="rtl"' : 'dir="ltr"';

      for (const page of allSettingsPages) {
        const html = renderToStaticMarkup(
          <PhoneSettings
            page={page}
            onPage={vi.fn()}
            settings={{ ...baseSettings, uiLang }}
            update={vi.fn()}
            onReset={vi.fn()}
            onLook={vi.fn()}
            accents={{ ultron: { label: 'Ultron red', c: '#ff2e2e' } } as never}
            pcVoices={[['bm_george', 'George']]}
            phoneVoices={[]}
            link={link}
            linked={true}
            onLink={vi.fn()}
            onSave={vi.fn()}
            onScan={vi.fn()}
            onForget={vi.fn()}
            adhd={false}
            onAdhd={vi.fn()}
            supporter={null}
            onKey={vi.fn(async () => true)}
            onSupport={vi.fn()}
            updates={updateState}
          />,
        ).replace(/<style>.*?<\/style>/gs, '');
        expect(html).toContain(expectedDir);
        expect(html).toContain(`lang="${uiLang}"`);
      }

      for (const step of ['start', 'key', 'gemma'] as const) {
        const setupHtml = renderToStaticMarkup(
          <PhoneSetup
            link={link}
            step={step}
            onStep={vi.fn()}
            onSave={vi.fn()}
            onScan={vi.fn()}
            onClose={vi.fn()}
            uiLang={uiLang}
          />,
        ).replace(/<style>.*?<\/style>/gs, '');
        expect(setupHtml).toContain(expectedDir);
        expect(setupHtml).toContain(`lang="${uiLang}"`);
      }

      const scanHtml = renderToStaticMarkup(<PhoneScan onLink={vi.fn()} onExit={vi.fn()} uiLang={uiLang} />).replace(
        /<style>.*?<\/style>/gs,
        '',
      );
      expect(scanHtml).toContain(expectedDir);

      const visionHtml = renderToStaticMarkup(
        <PhoneVision cam="back" onCam={vi.fn()} onExit={vi.fn()} onAsk={vi.fn()} uiLang={uiLang} />,
      ).replace(/<style>.*?<\/style>/gs, '');
      expect(visionHtml).toContain(expectedDir);

      const updateSheetHtml = renderToStaticMarkup(<UpdateSheet s={updateState} uiLang={uiLang} />).replace(
        /<style>.*?<\/style>/gs,
        '',
      );
      expect(updateSheetHtml).toContain(expectedDir);

      const whatsNewHtml = renderToStaticMarkup(
        <WhatsNew notes={NOTES[0]} onClose={vi.fn()} uiLang={uiLang} />,
      ).replace(/<style>.*?<\/style>/gs, '');
      expect(whatsNewHtml).toContain(expectedDir);

      // Technical inputs in PhoneLinkSettings and OtherAi preserve dir="ltr" even under RTL UI
      const otherHtml = renderToStaticMarkup(
        <OtherAi link={link} onChange={vi.fn()} onSave={vi.fn()} uiLang={uiLang} />,
      );
      expect(otherHtml).toContain('dir="ltr"');

      const linkSettingsHtml = renderToStaticMarkup(
        <PhoneLinkSettings
          link={link}
          linked={true}
          onChange={vi.fn()}
          onSave={vi.fn()}
          onScan={vi.fn()}
          onForget={vi.fn()}
          uiLang={uiLang}
        />,
      );
      expect(linkSettingsHtml).toContain('dir="ltr"');

      const updateRowHtml = renderToStaticMarkup(<UpdateRow s={updateState} uiLang={uiLang} />).replace(
        /<style>.*?<\/style>/gs,
        '',
      );
      expect(updateRowHtml).toContain('1.0.6');
    }
  });
});
