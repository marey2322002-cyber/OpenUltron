import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowLeft,
  AudioLines,
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Globe,
  Heart,
  KeyRound,
  MessageSquareText,
  Monitor,
  Palette,
  type LucideIcon,
} from 'lucide-react';
import { cloudNames, errorText, openKeyPage } from '../lib/brain';
import type { License } from '../lib/license';
import type { PhoneLink } from '../lib/phone';
import {
  accentLabel,
  dirOf,
  phoneStrings,
  speechLangLabel,
  UI_LANGS,
  voiceLangLabel,
  type SpeechLang,
  type UiLang,
  type VoiceLang,
} from '../lib/phoneI18n';
import { NOTES, type Notes } from '../lib/releaseNotes';
import type { Settings } from '../pages/UltronPage';
import { OtherAi, PhoneLinkSettings } from './PhoneLink';
import { GemmaStep, KeyStep, SETUP_CSS, useGemma } from './PhoneSetup';
import { UpdateRow, type UpdateState } from './PhoneUpdate';

/**
 * Native-style Android Settings for Ultron:
 * Categorized Material-3 cards, full English (LTR) & Arabic (RTL) localization,
 * and strictly separated Interface Language vs. Voice Recognition vs. Speech Output Language.
 */
export type SettingsPage =
  | 'menu'
  | 'ai'
  | 'gemma'
  | 'other'
  | 'pc'
  | 'voice'
  | 'talk'
  | 'look'
  | 'support'
  | 'about'
  | 'help'
  | 'notes';

const PARENT: Partial<Record<SettingsPage, SettingsPage>> = {
  gemma: 'ai',
  other: 'ai',
  help: 'about',
  notes: 'about',
};

/** Where "back" goes; null closes Settings. */
export const pageBefore = (page: SettingsPage): SettingsPage | null =>
  page === 'menu' ? null : PARENT[page] ?? 'menu';

const VOICE_LANGS: readonly VoiceLang[] = ['en-IN', 'en-GB', 'en-US', 'ar-SA', 'ar-EG', 'hi-IN', 'pt-BR'];
const SPEECH_LANGS: readonly SpeechLang[] = ['auto', ...VOICE_LANGS];

type LookId = Settings['orb'] | 'humanoid';
const LOOK_IDS: readonly LookId[] = ['neural', 'classic', 'humanoid'];
const lookOf = (s: Settings): LookId => (s.look === 'humanoid' ? 'humanoid' : s.orb);

type Props = {
  page: SettingsPage;
  onPage: (p: SettingsPage | null) => void;
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  onReset: () => void;
  onLook: (look: Settings['look'], orb: Settings['orb']) => void;
  accents: Record<Settings['accent'], { label: string; c: string }>;
  pcVoices: readonly (readonly [id: string, name: string])[];
  phoneVoices: SpeechSynthesisVoice[];
  link: PhoneLink;
  linked: boolean;
  onLink: (l: PhoneLink) => void;
  onSave: (l: PhoneLink) => void;
  onScan: () => void;
  onForget: () => void;
  adhd: boolean | null;
  onAdhd: (on: boolean) => void;
  supporter: License | null;
  onKey: (key: string) => Promise<boolean>;
  onSupport: () => void;
  updates: UpdateState;
};

export function PhoneSettings(p: Props) {
  const { page, onPage: go, settings: s, update, link } = p;
  const ui: UiLang = s.uiLang ?? 'en';
  const dir = dirOf(ui);
  const t = phoneStrings(ui);

  const gemma = useGemma();
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLElement>(null);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    title.current?.focus({ preventScroll: true });
  }, [page]);

  const clouds = cloudNames(link);
  const version = p.updates.mine.split('-')[0];
  const found = p.updates.update?.version;
  const male = s.kokoroVoice[1] === 'm';
  const voiceName = !p.linked || s.engine !== 'browser' ? (male ? t.maleVoice : t.femaleVoice) : t.phoneVoice;
  const speechPref: SpeechLang = s.speechLang ?? 'auto';
  const voiceSummary =
    speechPref === 'auto'
      ? `${voiceName}, ${voiceLangLabel(s.lang, ui)}`
      : `${voiceName}, ${voiceLangLabel(s.lang, ui)} → ${speechLangLabel(speechPref, ui)}`;

  const activeLookName = t.looks[lookOf(s)][0];
  const activeAccentName = accentLabel(s.accent, p.accents[s.accent].label, ui);
  const browserLangPrefix = (speechPref === 'auto' ? s.lang : speechPref).slice(0, 2);
  const matchingBrowserVoices = p.phoneVoices.filter((v) =>
    new RegExp(`^${browserLangPrefix}`, 'i').test(v.lang),
  );
  const shownBrowserVoices = matchingBrowserVoices.length ? matchingBrowserVoices : p.phoneVoices;

  return (
    <aside
      ref={body}
      className="jv-drawer ps"
      dir={dir}
      lang={ui}
      data-dir={dir}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ps-title"
    >
      <style>{SETUP_CSS + CSS}</style>
      <header className="ps-head">
        <button
          type="button"
          className="ph-ico ps-flip"
          onClick={() => go(pageBefore(page))}
          aria-label={page === 'menu' ? t.closeSettings : t.back}
        >
          <ArrowLeft size={24} />
        </button>
        <h2 id="ps-title" ref={title} tabIndex={-1}>
          {t.settingsTitles[page]}
        </h2>
      </header>

      <div className="ps-page" key={`${page}-${ui}`}>
        {page === 'menu' && (
          <>
            {/* Dedicated Interface Language Switcher (separate from Voice Recognition & Speech) */}
            <section className="ps-card ps-lang-card" aria-label={t.uiLanguageTitle}>
              <div className="ps-lang-top">
                <Globe size={21} aria-hidden />
                <div>
                  <strong className="ps-lang-head">{t.uiLanguageTitle}</strong>
                  <small>{t.uiLanguageHint}</small>
                </div>
              </div>
              <div className="ph-tabs pl-mode" role="group" aria-label={t.uiLanguageTitle}>
                {UI_LANGS.map(([code, label]) => (
                  <button
                    type="button"
                    key={code}
                    aria-pressed={ui === code}
                    onClick={() => update({ uiLang: code })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            <Card>
              <Row
                icon={KeyRound}
                name={t.settingsTitles.ai}
                now={clouds.join(', ') || (gemma?.state === 'ready' ? t.gemmaOnPhoneNow : t.addFreeKey)}
                onClick={() => go('ai')}
              />
              <Row
                icon={Monitor}
                name={t.settingsTitles.pc}
                now={
                  link.standalone
                    ? t.pcNotUsed
                    : p.linked
                      ? t.pcLinkedNow
                      : link.address && link.key
                        ? t.pcNotAnswering
                        : t.pcNotLinkedYet
                }
                onClick={() => go('pc')}
              />
            </Card>
            <Card>
              <Row icon={AudioLines} name={t.settingsTitles.voice} now={voiceSummary} onClick={() => go('voice')} />
              <Row
                icon={MessageSquareText}
                name={t.settingsTitles.talk}
                now={t.repliesNow(s.replyStyle === 'short' ? t.shortReplies : t.detailedReplies, s.callMe)}
                onClick={() => go('talk')}
              />
              <Row
                icon={Palette}
                name={t.settingsTitles.look}
                now={`${activeLookName}, ${activeAccentName}`}
                onClick={() => go('look')}
              />
            </Card>
            <Card>
              <Row
                icon={Heart}
                name={t.settingsTitles.support}
                now={p.supporter ? t.supportThanks(p.supporter.who) : t.supportSub}
                onClick={() => go('support')}
              />
              <Row
                icon={CircleHelp}
                name={t.settingsTitles.about}
                now={found ? t.versionReady(found) : t.versionNow(version)}
                dot={!!found}
                onClick={() => go('about')}
              />
            </Card>
          </>
        )}

        {page === 'ai' && (
          <>
            <div className="pu ps-pu">
              <KeyStep link={link} onSave={p.onSave} uiLang={ui} />
            </div>
            <Card>
              <Row
                name={t.settingsTitles.gemma}
                now={gemma?.state === 'ready' ? t.gemmaReadySub : t.gemmaDownloadSub}
                onClick={() => go('gemma')}
              />
              <Row
                name={t.settingsTitles.other}
                now={link.cloudKey ? t.otherKeyAdded : t.otherKeySub}
                onClick={() => go('other')}
              />
            </Card>
          </>
        )}
        {page === 'gemma' && (
          <div className="pu ps-pu">
            <GemmaStep link={link} gemma={gemma} onSave={p.onSave} uiLang={ui} />
          </div>
        )}
        {page === 'other' && <OtherAi link={link} onChange={p.onLink} onSave={p.onSave} uiLang={ui} />}

        {page === 'pc' && (
          <>
            <PhoneLinkSettings
              link={link}
              linked={p.linked}
              onChange={p.onLink}
              onSave={p.onSave}
              onScan={p.onScan}
              onForget={p.onForget}
              uiLang={ui}
            />
            {p.linked && (
              <label className="ps-field">
                <span>{t.pcAnswersWith}</span>
                <select value={s.model} onChange={(e) => update({ model: e.target.value as Settings['model'] })}>
                  <option value="ultron-free">{t.pcCloudFirst}</option>
                  <option value="qwen3.5:2b">{t.pcLocalOnly}</option>
                </select>
              </label>
            )}
          </>
        )}

        {page === 'voice' && (
          <>
            {/* 1. Voice Recognition Language (Mic Input) */}
            <label className="ps-field">
              <span>{t.voiceRecogLabel}</span>
              <select value={s.lang} onChange={(e) => update({ lang: e.target.value as Settings['lang'] })}>
                {VOICE_LANGS.map((l) => (
                  <option key={l} value={l}>
                    {voiceLangLabel(l, ui)}
                  </option>
                ))}
              </select>
              <small>{t.voiceRecogHint}</small>
            </label>

            {/* 2. Speech Output Language (TTS Output — separated from both UI and Mic!) */}
            <label className="ps-field">
              <span>{t.speechOutputLabel}</span>
              <select
                value={speechPref}
                onChange={(e) => update({ speechLang: e.target.value as SpeechLang })}
              >
                {SPEECH_LANGS.map((l) => (
                  <option key={l} value={l}>
                    {speechLangLabel(l, ui)}
                  </option>
                ))}
              </select>
              <small>{t.speechOutputHint}</small>
            </label>

            {p.linked && (
              <label className="ps-field">
                <span>{t.voiceEngineLabel}</span>
                <select value={s.engine} onChange={(e) => update({ engine: e.target.value as Settings['engine'] })}>
                  <option value="ultron">{t.engineUltron}</option>
                  <option value="browser">{t.engineBrowser}</option>
                  <option value="kokoro">{t.engineKokoro}</option>
                </select>
              </label>
            )}

            {!p.linked ? (
              <Pick
                name={t.voiceLabel}
                now={male ? 'bm_george' : 'bf_emma'}
                from={[
                  ['bm_george', t.maleVoice],
                  ['bf_emma', t.femaleVoice],
                ]}
                onPick={(v) => update({ kokoroVoice: v })}
              />
            ) : s.engine === 'browser' ? (
              <label className="ps-field">
                <span>{t.voiceLabel}</span>
                <select value={s.browserVoice} onChange={(e) => update({ browserVoice: e.target.value })}>
                  <option value="">{t.autoBritishVoice}</option>
                  {shownBrowserVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} · {v.lang}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="ps-field">
                <span>{t.voiceLabel}</span>
                <select value={s.kokoroVoice} onChange={(e) => update({ kokoroVoice: e.target.value })}>
                  {p.pcVoices.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="ps-field">
              <span className="ps-range-head">
                {t.speakingSpeed} <output>{s.rate.toFixed(2)}×</output>
              </span>
              <input
                type="range"
                min="0.7"
                max="1.5"
                step="0.05"
                value={s.rate}
                onChange={(e) => update({ rate: Number(e.target.value) })}
              />
            </label>

            <Card>
              <Switch
                name={t.wakeWordTitle}
                now={t.wakeWordSub}
                on={s.wakeWord}
                onFlip={(on) => update({ wakeWord: on })}
              />
            </Card>
          </>
        )}

        {page === 'talk' && (
          <>
            <Pick
              name={t.repliesPick}
              now={s.replyStyle}
              from={[
                ['short', t.shortReplies],
                ['detailed', t.detailedReplies],
              ]}
              onPick={(v) => update({ replyStyle: v })}
            />
            <label className="ps-field">
              <span>{t.callsYouLabel}</span>
              <input
                dir="auto"
                value={s.callMe}
                onChange={(e) => update({ callMe: e.target.value })}
                placeholder={t.callsYouPlaceholder}
              />
            </label>
            <label className="ps-field">
              <span>{t.creatorLabel}</span>
              <input
                dir="auto"
                value={s.creator}
                onChange={(e) => update({ creator: e.target.value })}
                placeholder={t.creatorPlaceholder}
              />
              <small>{t.staysOnPhone}</small>
            </label>
            {p.adhd !== null && (
              <Card>
                <Switch name={t.adhdTitle} now={t.adhdSub} on={p.adhd} onFlip={p.onAdhd} />
              </Card>
            )}
          </>
        )}

        {page === 'look' && (
          <>
            <Pick
              name={t.uiLanguageTitle}
              now={ui}
              from={UI_LANGS.map(([code, label]) => [code, label])}
              onPick={(code) => update({ uiLang: code })}
            />
            <fieldset className="ps-fieldset">
              <legend>{t.defaultLookLegend}</legend>
              <Card>
                {LOOK_IDS.map((l) => {
                  const [name, about] = t.looks[l];
                  return (
                    <label key={l} className="ps-row">
                      <span>
                        <b>{name}</b>
                        <small>{about}</small>
                      </span>
                      <input
                        type="radio"
                        name="look"
                        checked={lookOf(s) === l}
                        onChange={() => p.onLook(l === 'humanoid' ? 'humanoid' : 'orb', l === 'humanoid' ? s.orb : l)}
                      />
                    </label>
                  );
                })}
              </Card>
            </fieldset>
            <p className="jv-hint">{t.lookHint}</p>
            <fieldset className="ps-fieldset">
              <legend>
                {t.colourLegend} <output>{activeAccentName}</output>
              </legend>
              <div className="jv-swatches">
                {(Object.keys(p.accents) as Settings['accent'][]).map((k) => (
                  <button
                    type="button"
                    key={k}
                    className={s.accent === k ? 'on' : ''}
                    style={{ '--sw': p.accents[k].c } as CSSProperties}
                    onClick={() => update({ accent: k })}
                    aria-label={accentLabel(k, p.accents[k].label, ui)}
                    aria-pressed={s.accent === k}
                  />
                ))}
              </div>
            </fieldset>
          </>
        )}

        {page === 'support' && (
          <Support supporter={p.supporter} onKey={p.onKey} onSupport={p.onSupport} uiLang={ui} />
        )}

        {page === 'about' && (
          <>
            <UpdateRow s={p.updates} uiLang={ui} />
            <Card>
              <Row name={t.whatsNewRow} now={t.whatsNewSub} onClick={() => go('notes')} />
              <Row name={t.whatCanSayRow} now={t.whatCanSaySub} onClick={() => go('help')} />
            </Card>
            <Links
              from={[
                ['problem', t.linkProblem[0], t.linkProblem[1]],
                ['privacy', t.linkPrivacy[0], t.linkPrivacy[1]],
                ['star', t.linkSource[0], t.linkSource[1]],
                ['credits', t.linkCredits[0], t.linkCredits[1]],
              ]}
            />
            <Reset onReset={p.onReset} uiLang={ui} />
          </>
        )}

        {page === 'help' && (
          <Card>
            {t.helpItems.map(([name, text, say]) => (
              <div key={name} className="ps-text">
                <b>{name}</b>
                <p>{text}</p>
                {say && <q dir="auto">{say}</q>}
              </div>
            ))}
          </Card>
        )}

        {page === 'notes' && (
          <>
            {NOTES.map((n) => (
              <section key={n.version} aria-labelledby={`v${n.version}`}>
                <h3 id={`v${n.version}`}>
                  {t.versionHeading(n.version)}
                  {n.version === version && <small>{t.youHaveThisOne}</small>}
                </h3>
                <Card>
                  <Changes notes={n} />
                </Card>
              </section>
            ))}
            <Links from={[['releases', t.linkReleases[0], t.linkReleases[1]]]} />
          </>
        )}
      </div>
    </aside>
  );
}

/** Once after an update: what the new version brings. */
export function WhatsNew({
  notes,
  onClose,
  uiLang = 'en',
}: {
  notes: Notes;
  onClose: () => void;
  uiLang?: UiLang;
}) {
  const t = phoneStrings(uiLang);
  const dir = dirOf(uiLang);
  return (
    <div className="ph-scrim up-over" dir={dir} lang={uiLang} onClick={onClose}>
      <style>{CSS}</style>
      <section
        className="ph-sheet ps-new"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ps-new"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ph-handle" aria-hidden />
        <h2 id="ps-new">{t.whatsNewIn(notes.version)}</h2>
        <div className="ps-scroll" tabIndex={0} role="group" aria-label={t.changesGroup}>
          <Changes notes={notes} />
        </div>
        <button type="button" className="ph-start" autoFocus onClick={onClose}>
          {t.gotIt}
        </button>
      </section>
    </div>
  );
}

const Changes = ({ notes }: { notes: Notes }) =>
  notes.items.map(([name, text]) => (
    <div key={name} className="ps-text" dir="auto">
      <b>{name}</b>
      <p>{text}</p>
    </div>
  ));

const Card = ({ children }: { children: ReactNode }) => <div className="ps-card">{children}</div>;

function Row({
  icon: Icon,
  name,
  now,
  dot,
  out,
  onClick,
}: {
  icon?: LucideIcon;
  name: string;
  now: string;
  dot?: boolean;
  out?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="ps-row" onClick={onClick}>
      {Icon && <Icon size={23} strokeWidth={1.75} aria-hidden />}
      <span>
        <b>{name}</b>
        <small className={dot ? 'on' : ''}>{now}</small>
      </span>
      {out ? <ExternalLink size={18} aria-hidden /> : <ChevronRight className="ps-chev" size={20} aria-hidden />}
    </button>
  );
}

function Switch({
  name,
  now,
  on,
  onFlip,
}: {
  name: string;
  now: string;
  on: boolean;
  onFlip: (on: boolean) => void;
}) {
  return (
    <label className="ps-row">
      <span>
        <b>{name}</b>
        <small>{now}</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="ps-switch"
        checked={on}
        onChange={(e) => onFlip(e.target.checked)}
      />
    </label>
  );
}

/** Segmented choice control: every option in sight, one tap. */
function Pick<T extends string>({
  name,
  now,
  from,
  onPick,
}: {
  name: string;
  now: T;
  from: [T, string][];
  onPick: (v: T) => void;
}) {
  return (
    <div className="ps-pick">
      <span>{name}</span>
      <div className="ph-tabs pl-mode" role="group" aria-label={name}>
        {from.map(([v, label]) => (
          <button type="button" key={v} aria-pressed={now === v} onClick={() => onPick(v)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Links({
  from,
}: {
  from: [page: Parameters<typeof openKeyPage>[0], name: string, now: string][];
}) {
  const [note, setNote] = useState('');
  return (
    <>
      <Card>
        {from.map(([page, name, now]) => (
          <Row
            key={page}
            out
            name={name}
            now={now}
            onClick={() => (setNote(''), void openKeyPage(page).catch((e) => setNote(errorText(e))))}
          />
        ))}
      </Card>
      {note && (
        <p className="jv-hint" role="alert">
          {note}
        </p>
      )}
    </>
  );
}

function Reset({ onReset, uiLang = 'en' }: { onReset: () => void; uiLang?: UiLang }) {
  const t = phoneStrings(uiLang);
  const [step, setStep] = useState<'' | 'ask' | 'done'>('');
  if (step !== 'ask')
    return (
      <>
        <button type="button" className="jv-reset" onClick={() => setStep('ask')}>
          {t.resetButton}
        </button>
        {step && (
          <p className="jv-hint" role="status">
            {t.resetDone}
          </p>
        )}
      </>
    );
  return (
    <div className="ps-ask" role="alertdialog" aria-label={t.resetAskLabel}>
      <p>{t.resetAskBody}</p>
      <button type="button" className="jv-reset jv-go" onClick={() => (onReset(), setStep('done'))}>
        {t.resetConfirm}
      </button>
      <button type="button" className="jv-reset" autoFocus onClick={() => setStep('')}>
        {t.cancel}
      </button>
    </div>
  );
}

function Support({
  supporter,
  onKey,
  onSupport,
  uiLang = 'en',
}: {
  supporter: Props['supporter'];
  onKey: Props['onKey'];
  onSupport: () => void;
  uiLang?: UiLang;
}) {
  const t = phoneStrings(uiLang);
  const [key, setKey] = useState('');
  const [bad, setBad] = useState(false);
  return (
    <>
      <p className="jv-hint">{t.supportHint}</p>
      <button type="button" className="jv-reset jv-go" onClick={onSupport}>
        {t.supportCta}
      </button>
      {supporter ? (
        <p className="jv-hint">{t.supporterActive(supporter.who, supporter.exp)}</p>
      ) : (
        <form onSubmit={(e) => (e.preventDefault(), void onKey(key).then((ok) => setBad(!ok)))}>
          <label className="ps-field">
            <span>{t.supporterKeyLabel}</span>
            <input
              dir="ltr"
              value={key}
              onChange={(e) => (setKey(e.target.value), setBad(false))}
              placeholder="PRO1...."
              spellCheck={false}
              autoCapitalize="none"
            />
          </label>
          <button type="submit" className="jv-reset" disabled={!key.trim()}>
            {t.addKeyBtn}
          </button>
          <p className="jv-hint" role="status">
            {bad ? t.badSupporterKey : t.supporterNote}
          </p>
        </form>
      )}
    </>
  );
}

const CSS = `
.jv-phone .jv-drawer.ps{
  position:fixed;inset:0;z-index:12;display:block;color-scheme:dark;
  padding:0 16px max(env(safe-area-inset-bottom),28px);
  background:#0a0304;overflow-y:auto;
  font-family:"Geist Variable","Noto Sans Arabic","Segoe UI",Roboto,system-ui,sans-serif;
  animation:ps-in-ltr .22s cubic-bezier(.22,1,.36,1);
}
.jv-phone .jv-drawer.ps[dir="rtl"]{animation:ps-in-rtl .22s cubic-bezier(.22,1,.36,1)}
.ps-head{
  position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:10px;
  max-width:640px;margin:0 auto;padding:max(env(safe-area-inset-top),32px) 0 14px;
  background:rgba(10,3,4,.92);backdrop-filter:blur(16px);
}
.ps-head .ph-ico{flex:none;margin-inline-start:-8px}
[dir="rtl"] .ps-flip svg,[dir="rtl"] .ps-chev{transform:scaleX(-1)}
.jv-phone .ps-head h2{flex:1;min-width:0;margin:0;font-size:22px;font-weight:600;line-height:1.2;outline:none;overflow-wrap:anywhere}
[dir="rtl"] .ps-head h2{letter-spacing:0}

.ps-page{
  display:flex;flex-direction:column;gap:18px;max-width:640px;margin:0 auto;padding-top:4px;
  animation:ps-in-ltr .2s cubic-bezier(.22,1,.36,1);
}
[dir="rtl"] .ps-page{animation:ps-in-rtl .2s cubic-bezier(.22,1,.36,1)}
@keyframes ps-in-ltr{from{opacity:0;transform:translateX(20px)}}
@keyframes ps-in-rtl{from{opacity:0;transform:translateX(-20px)}}

.ps-card{overflow:hidden;border:1px solid var(--edge);border-radius:24px;background:#1a0a0b}
.ps-card>*+*{border-top:1px solid var(--edge)}

.ps-lang-card{padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.ps-lang-card>*+*{border-top:0}
.ps-lang-top{display:flex;align-items:flex-start;gap:12px}
.ps-lang-top svg{flex:none;margin-top:2px;color:color-mix(in srgb,var(--acc) 70%,#fff)}
.ps-lang-head{display:block;font-size:16.5px;font-weight:600;color:var(--text)}

.jv-phone .jv-drawer .ps-row{
  display:flex;flex-direction:row;align-items:center;gap:16px;width:100%;min-height:70px;
  padding:12px 18px;border-width:0;background:none;color:var(--text);text-align:start;
  font:400 16px/1.38 inherit;cursor:pointer;
}
.ps-card>.ps-row+.ps-row{border-top:1px solid var(--edge)!important}
.ps-row:active{background:rgba(255,255,255,.07)}
.ps-row:focus-visible{outline-offset:-3px}
.ps-row>svg{flex:none;color:var(--muted)}
.ps-row>svg:first-child{color:color-mix(in srgb,var(--acc) 66%,#fff)}
.ps-row span{flex:1;min-width:0}
.ps b,.ps-new b{font-weight:600}
.ps-row b{display:block;font-size:16.5px}
.ps small{display:block;margin-top:2px;font-size:13.5px;line-height:1.42;color:var(--muted);overflow-wrap:anywhere}
.ps small.on{color:var(--text)}
.ps small.on::before{content:"";display:inline-block;width:8px;height:8px;margin-inline-end:8px;border-radius:50%;background:var(--acc)}

.ps-field{
  display:flex;flex-direction:column;gap:8px;padding:14px 16px;
  border:1px solid var(--edge);border-radius:22px;background:#1a0a0b;
  font-size:15px;font-weight:500;color:var(--text);
}
.ps-field select,.ps-field input:not([type=range]){
  width:100%;min-height:48px;padding:0 14px;border:1px solid var(--edge);border-radius:14px;
  background:#110506;color:var(--text);font:450 15.5px/1.3 inherit;
}
.ps-field input[type=range]{width:100%;height:32px;accent-color:var(--acc)}
.ps-range-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ps-range-head output{font-variant-numeric:tabular-nums;color:var(--muted);font-weight:500}

.ps-fieldset{border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.ps legend{padding:0 4px 4px;font-size:14.5px;font-weight:600;color:var(--muted)}
.ps legend output{float:none;margin-inline-start:10px;font-size:14.5px;font-weight:400;color:var(--text)}

.ps-pick{display:flex;flex-direction:column;gap:8px;font-size:14.5px;font-weight:500;color:var(--muted)}
.ps .pl-mode{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;width:100%}
.ps-pick .ph-tabs button,.ps .pl-mode button{min-width:0;min-height:44px;padding-inline:10px;overflow-wrap:anywhere}
.ps input[type=radio]{flex:none;width:22px;height:22px;margin:0;accent-color:var(--acc)}

.ps-text{padding:16px 18px;font-size:15.5px;line-height:1.48;text-align:start}
.ps-text b{font-size:16.5px}
.ps-text p{margin:4px 0 0;color:var(--muted);text-wrap:pretty}
.ps-text q{display:block;margin-top:8px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.05);color:var(--text)}

.ps h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin:0 0 10px;font:600 17.5px/1.3 inherit;color:var(--text)}
.ps h3 small{margin:0;font-weight:400}
.ps form,.ps-ask{display:flex;flex-direction:column;gap:12px}
.ps-ask{padding:16px;border:1px solid var(--edge);border-radius:22px;background:#1a0a0b}
.ps-ask p{margin:0;font-size:15.5px;line-height:1.48;color:var(--text)}
.ps .jv-hint{margin:0;font-size:14px;line-height:1.45;color:var(--muted)}
.ps .jv-reset{
  flex:none;width:100%;min-height:50px;padding:0 18px;
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  border:1px solid var(--edge);border-radius:25px;background:rgba(255,255,255,.04);
  color:var(--text);font:500 15.5px/1.2 inherit;cursor:pointer;
}
.ps .jv-go{
  border-color:color-mix(in srgb,var(--acc) 75%,transparent);
  background:linear-gradient(145deg,color-mix(in srgb,var(--acc) 36%,transparent),color-mix(in srgb,var(--acc) 18%,transparent));
}
.jv-phone .jv-drawer .pu.ps-pu{position:static;padding:0;overflow:visible;background:none}
.jv-phone .ps-new{height:auto;max-height:86dvh;padding:10px 18px max(env(safe-area-inset-bottom),22px)}
.ps-new h2{margin:0;padding:4px 8px 10px;font:600 24px/1.22 inherit;letter-spacing:-.01em}
[dir="rtl"] .ps-new h2{letter-spacing:0}
.ps-scroll{flex:1;min-height:0;overflow-y:auto;padding:0;margin-bottom:14px;border:1px solid var(--edge);border-radius:20px;background:#1a0a0b}
.ps-scroll>*+*{border-top:1px solid var(--edge)}
.ps-new .ph-start{flex:none;width:100%}
.jv-phone .ps .jv-swatches{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:12px;padding:6px 2px}
.jv-phone .ps .jv-swatches button{
  width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,255,255,.18);
  background:var(--sw);cursor:pointer;position:relative;
}
.jv-phone .ps .jv-swatches button.on{
  border-color:#fff;box-shadow:0 0 0 3px color-mix(in srgb,var(--sw) 55%,transparent);transform:scale(1.08);
}
@media (max-width:360px){
  .ps .pl-mode{grid-auto-flow:row;grid-template-columns:1fr}
}
@media (prefers-reduced-motion:reduce){.jv-phone .jv-drawer.ps,.ps-page{animation:none}}
`;
