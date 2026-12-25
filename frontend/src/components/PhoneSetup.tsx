import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Globe, KeyRound, Monitor, Smartphone, X } from 'lucide-react';
import {
  cloudNames,
  copyPcKeys,
  errorText,
  forgetPaidPcKeys,
  FREE,
  gemmaDelete,
  gemmaGet,
  gemmaState,
  keyOwner,
  openKeyPage,
  pasteKey,
  pcKeys,
  tryKey,
  type GemmaState,
  type Paid,
  type Provider,
} from '../lib/brain';
import type { PhoneLink } from '../lib/phone';
import { dirOf, phoneStrings, type UiLang } from '../lib/phoneI18n';

export type SetupStep = 'start' | 'key' | 'gemma';
const NAMES: Record<Provider, string> = {
  openrouter: 'OpenRouter',
  nvidia: 'NVIDIA',
  google: 'Google',
  claude: 'Claude',
  openai: 'OpenAI',
};
const BRAINS: (Provider | 'other')[] = ['openrouter', 'nvidia', 'google', 'claude', 'openai', 'other'];
const MAKE: Record<Provider, string> = {
  openrouter: 'Create Key',
  nvidia: 'Generate API Key',
  google: 'Create API key',
  claude: 'Create Key',
  openai: 'Create new secret key',
};

/** Gemma's download, looked at every second. */
export function useGemma(): GemmaState | null {
  const [gemma, setGemma] = useState<GemmaState | null>(null);
  useEffect(() => {
    const look = () => void gemmaState().then(setGemma);
    look();
    const id = setInterval(look, 1000);
    return () => clearInterval(id);
  }, []);
  return gemma;
}

/** First run on the phone: three ways, none needs the others. Later the same steps are pages in Settings. */
export function PhoneSetup(p: {
  link: PhoneLink;
  step: SetupStep;
  onStep: (s: SetupStep) => void;
  onSave: (l: PhoneLink) => void;
  onScan: () => void;
  onClose: () => void;
  uiLang?: UiLang;
  onUiLang?: (lang: UiLang) => void;
}) {
  const { link, step, onStep: setStep } = p;
  const ui: UiLang = p.uiLang ?? 'en';
  const dir = dirOf(ui);
  const t = phoneStrings(ui);
  const gemma = useGemma();
  const clouds = cloudNames(link);
  const ready = clouds.length > 0 || gemma?.state === 'ready';

  return (
    <div className="pu" dir={dir} lang={ui} role="dialog" aria-modal="true" aria-label={t.setupDialogLabel}>
      <div className="pu-shell">
        <header>
          {step === 'start' ? (
            <span />
          ) : (
            <button type="button" className="ph-ico pu-back" onClick={() => setStep('start')} aria-label={t.back}>
              <ArrowLeft size={24} />
            </button>
          )}
          <div className="pu-head-actions">
            {p.onUiLang && (
              <button
                type="button"
                className="ph-lang-btn"
                onClick={() => p.onUiLang?.(ui === 'ar' ? 'en' : 'ar')}
                aria-label={t.switchLangLabel}
              >
                <Globe size={15} aria-hidden />
                <span>{t.switchLangShort}</span>
              </button>
            )}
            <button type="button" className="ph-ico" onClick={p.onClose} aria-label={t.closeSetup}>
              <X size={24} />
            </button>
          </div>
        </header>
        {step === 'start' && (
          <>
            <h2>{t.setupTitle}</h2>
            <p>{t.setupSubtitle}</p>
            <button type="button" className="pu-way" onClick={p.onScan}>
              <Monitor size={26} aria-hidden />
              <span>
                <b>{t.setupLinkPc}</b>
                <small>{t.setupLinkPcSub}</small>
              </span>
            </button>
            <button type="button" className="pu-way" onClick={() => setStep('key')}>
              {clouds.length ? <Check size={26} aria-hidden /> : <KeyRound size={26} aria-hidden />}
              <span>
                <b>{t.setupAiKey}</b>
                <small>{clouds.length ? t.setupAiKeyReady(clouds.join(', ')) : t.setupAiKeySub}</small>
              </span>
            </button>
            <button type="button" className="pu-way" onClick={() => setStep('gemma')}>
              {gemma?.state === 'ready' ? <Check size={26} aria-hidden /> : <Smartphone size={26} aria-hidden />}
              <span>
                <b>{t.setupOnPhone}</b>
                <small>{gemma?.state === 'ready' ? t.setupOnPhoneReady : t.setupOnPhoneSub}</small>
              </span>
            </button>
            <button type="button" className={ready ? 'jv-reset jv-go' : 'jv-reset'} onClick={p.onClose}>
              {ready ? t.done : t.later}
            </button>
          </>
        )}
        {step === 'key' && (
          <>
            <h2>{t.yourAiKeys}</h2>
            <KeyStep link={link} onSave={p.onSave} uiLang={ui} />
          </>
        )}
        {step === 'gemma' && (
          <>
            <h2>{t.settingsTitles.gemma}</h2>
            <GemmaStep link={link} gemma={gemma} onSave={p.onSave} onDone={() => setStep('start')} uiLang={ui} />
          </>
        )}
      </div>
      <style>{SETUP_CSS}</style>
    </div>
  );
}

/** Every AI service in its own section: its key, and a switch once it has one. A paid one asks before it goes on. */
export function KeyStep({
  link,
  onSave,
  uiLang = 'en',
}: {
  link: PhoneLink;
  onSave: (l: PhoneLink) => void;
  uiLang?: UiLang;
}) {
  const t = phoneStrings(uiLang);
  const [open, setOpen] = useState<Provider | null>(null);
  const [asking, setAsking] = useState<Paid | null>(null);
  const [key, setKey] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [paidBusy, setPaidBusy] = useState(false);
  const [paidNote, setPaidNote] = useState('');
  const pc = pcKeys();
  const show = (p: Provider | null) => (setOpen(p), setKey(''), setNote(''));

  const add = async (raw: string) => {
    const k = raw.trim();
    const owner = keyOwner(k);
    setKey(k);
    if (!owner) return setNote(t.badKeyFormat);
    setBusy(true);
    setNote(t.checkingKey);
    const problem = await tryKey(link, owner, k);
    setBusy(false);
    if (problem) return setNote(problem);
    onSave({ ...link, [owner]: k });
    show(null);
    if (!FREE.includes(owner)) setAsking(owner as Paid);
  };
  const flip = (b: Provider | 'other', on: boolean) => {
    if (FREE.includes(b as Provider))
      onSave({ ...link, off: on ? link.off.filter((x) => x !== b) : [...link.off, b as Provider] });
    else if (on) {
      setPaidNote('');
      setAsking(b as Paid);
    } else {
      forgetPaidPcKeys();
      onSave({ ...link, paid: '' });
    }
  };
  const enablePaid = async (b: Paid) => {
    setPaidNote('');
    const cur = pcKeys();
    const hasOwn = b === 'other' ? !!link.cloudKey : !!link[b];
    const hasCopied = b === 'other' ? !!cur.other : !!cur[b];
    if (!hasOwn && !hasCopied) {
      if (!link.address || !link.key) {
        return setPaidNote(t.linkPcFirstForKey);
      }
      setPaidBusy(true);
      const ok = await copyPcKeys(link.address, link.key, true);
      setPaidBusy(false);
      const latest = pcKeys();
      const copied = ok && (b === 'other' ? !!latest.other : !!latest[b]);
      if (!copied) {
        return setPaidNote(t.connectPcFirstForKey(b === 'other' ? 'AI' : NAMES[b]));
      }
    }
    onSave({ ...link, paid: b });
    setAsking(null);
  };

  return (
    <>
      <p>{t.keyStepIntro}</p>
      {BRAINS.map((b) => {
        const free = FREE.includes(b as Provider);
        const pcHasAvail = !free && !!pc.paid_available?.includes(b as Paid);
        const mine = b === 'other' ? link.cloudKey : link[b];
        const hasCopied = !!(mine || pc[b]);
        const has = hasCopied || pcHasAvail;
        if (b === 'other' && !has) return null;
        const name = b === 'other' ? t.settingsTitles.other : NAMES[b];
        const on = hasCopied && (free ? !link.off.includes(b as Provider) : link.paid === b);
        const keySource = mine ? t.keyAdded : pc[b] ? t.keyFromPc : t.keyOnPc;
        return (
          <section key={b} className="pu-ai" aria-label={name}>
            <div>
              <button type="button" onClick={() => b !== 'other' && show(open === b ? null : b)} aria-expanded={open === b}>
                <b>{name}</b>
                <small>
                  {free ? t.freeLabel : t.paidLabel} · {!has ? t.addAKey : `${keySource}, ${on ? t.stateOn : t.stateOff}`}
                </small>
              </button>
              {has && (
                <input
                  type="checkbox"
                  role="switch"
                  className="ps-switch"
                  checked={on}
                  onChange={(e) => flip(b, e.target.checked)}
                  aria-label={t.useProvider(name)}
                />
              )}
            </div>
            {asking === b && (
              <div className="pu-cost" role="alertdialog" aria-label={`${t.useProvider(name)}?`}>
                <p>
                  <b>{t.costWarnTitle}</b> {t.costWarnBody(name)}
                </p>
                <button
                  type="button"
                  className="jv-reset jv-go"
                  disabled={paidBusy}
                  onClick={() => void enablePaid(b as Paid)}
                >
                  {paidBusy ? t.copyingFromPc : t.yesUseProvider(name)}
                </button>
                <button
                  type="button"
                  className="jv-reset"
                  disabled={paidBusy}
                  onClick={() => (setAsking(null), setPaidNote(''))}
                >
                  {t.keepOff}
                </button>
                {paidNote && <p role="status">{paidNote}</p>}
              </div>
            )}
            {open === b && (
              <>
                <ol>
                  <li>
                    {t.openAndSignIn(name)} {t.signInNotes[b]}
                    <button
                      type="button"
                      className="jv-reset jv-go"
                      onClick={() => void openKeyPage(b).catch((e) => setNote(errorText(e)))}
                    >
                      {t.openProvider(name)}
                    </button>
                  </li>
                  <li>
                    {t.tapMakeKeyPrefix}
                    <b>{MAKE[b]}</b>
                    {t.tapMakeKeySuffix}
                  </li>
                  <li>
                    {t.comeBackPaste}
                    <button
                      type="button"
                      className="jv-reset jv-go"
                      disabled={busy}
                      onClick={() => void pasteKey().then(add).catch((e) => setNote(errorText(e)))}
                    >
                      {t.pasteMyKey}
                    </button>
                  </li>
                </ol>
                <form onSubmit={(e) => (e.preventDefault(), void add(key))}>
                  <input
                    type="password"
                    dir="ltr"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder={t.typeKeyHere}
                    aria-label={t.aiKeyAria}
                    autoComplete="off"
                  />
                  {key && (
                    <button type="submit" className="jv-reset" disabled={busy}>
                      {t.addBtn}
                    </button>
                  )}
                </form>
                <p role="status">{note || t.keyStaysLocal}</p>
                {mine && (
                  <button
                    type="button"
                    className="jv-reset"
                    onClick={() => (onSave({ ...link, [b]: '', paid: link.paid === b ? '' : link.paid }), show(null))}
                  >
                    {t.removeThisKey}
                  </button>
                )}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}

export function GemmaStep({
  link,
  gemma,
  onSave,
  onDone,
  uiLang = 'en',
}: {
  link: PhoneLink;
  gemma: GemmaState | null;
  onSave: (l: PhoneLink) => void;
  onDone?: () => void;
  uiLang?: UiLang;
}) {
  const t = phoneStrings(uiLang);
  const [note, setNote] = useState('');
  const s = gemma?.state ?? 'none';
  const pct = Math.min(100, Math.round((gemma?.done ?? 0) * 100));
  const get = () => (setNote(''), void gemmaGet().catch((e) => setNote(errorText(e))));
  return (
    <>
      <p>{t.gemmaIntro}</p>
      {gemma?.lowMemory && s !== 'ready' && <p className="pu-warn">{t.gemmaLowMem}</p>}
      {(s === 'none' || s === 'failed') && (
        <>
          {s === 'failed' && !note && <p role="status">{t.gemmaFailed}</p>}
          <button type="button" className="jv-reset jv-go" onClick={get}>
            {t.downloadGemmaBtn}
          </button>
        </>
      )}
      {(s === 'loading' || s === 'waiting' || s === 'checking') && (
        <>
          <progress max={100} value={s === 'checking' ? 100 : pct} aria-label={t.downloadProgressLabel} />
          <p role="status">
            {s === 'checking' ? t.gemmaChecking : s === 'waiting' ? t.gemmaWaitingWifi : t.gemmaDownloading(pct)}
          </p>
        </>
      )}
      {s === 'ready' && (
        <>
          <label className="pu-check">
            <input
              type="checkbox"
              className="ps-switch"
              role="switch"
              checked={link.gemmaFirst}
              onChange={(e) => onSave({ ...link, gemmaFirst: e.target.checked })}
            />
            <span>
              <b>{t.gemmaFirstCheck}</b>
            </span>
          </label>
          {onDone && (
            <button type="button" className="jv-reset jv-go" onClick={onDone}>
              {t.done}
            </button>
          )}
        </>
      )}
      {s !== 'none' && s !== 'checking' && (
        <button type="button" className="jv-reset" onClick={() => void gemmaDelete()}>
          {s === 'ready' ? t.deleteModelBtn : t.cancelDownload}
        </button>
      )}
      <p role="alert">{note}</p>
    </>
  );
}

export const SETUP_CSS = `
.pu{
  position:absolute;inset:0;z-index:11;overflow-y:auto;
  padding:max(env(safe-area-inset-top),32px) 18px max(env(safe-area-inset-bottom),28px);
  background:#0a0304;color:var(--text);
  font:400 16px/1.48 "Geist Variable","Noto Sans Arabic","Segoe UI",Roboto,system-ui,sans-serif;
}
.pu-shell{max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.pu-shell>header{display:flex;align-items:center;justify-content:space-between;flex:none}
.pu-head-actions{display:flex;align-items:center;gap:6px}
[dir="rtl"] .pu-back svg{transform:scaleX(-1)}
.pu h2{margin:0 0 -2px;font-size:clamp(26px,7vw,32px);font-weight:500;line-height:1.18;letter-spacing:-.02em}
[dir="rtl"] .pu h2{letter-spacing:0}
.pu p{margin:0;color:var(--muted)}.pu p:empty{display:none}.pu .pu-warn{color:#ffb4a0}
.pu-way{
  display:flex;align-items:center;gap:16px;flex:none;min-height:92px;padding:18px 20px;
  border:1px solid var(--edge);border-radius:24px;background:#1b0b0c;color:var(--text);
  text-align:start;font:inherit;cursor:pointer;
}
.pu-way:active{background:#291012}
.pu-way svg{flex:none;color:color-mix(in srgb,var(--acc) 78%,#fff)}
.pu b{font-weight:600}.pu-way b{font-size:17.5px}.pu small{display:block;margin-top:3px;font-size:14.5px;line-height:1.42;color:var(--muted)}
.pu .jv-reset{
  flex:none;width:100%;min-height:52px;padding:0 20px;
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  border:1px solid var(--edge);border-radius:26px;background:rgba(255,255,255,.04);
  color:var(--text);font:500 15.5px/1.2 inherit;cursor:pointer;
}
.pu .jv-go{
  border-color:color-mix(in srgb,var(--acc) 75%,transparent);
  background:linear-gradient(145deg,color-mix(in srgb,var(--acc) 34%,transparent),color-mix(in srgb,var(--acc) 18%,transparent));
}
.pu .jv-reset:disabled{opacity:.48;cursor:not-allowed}
.pu-ai{flex:none;display:flex;flex-direction:column;gap:14px;padding:6px 18px;border:1px solid var(--edge);border-radius:24px;background:#1b0b0c}
.pu-ai>div:first-child{display:flex;align-items:center;gap:14px}
.pu-ai>div:first-child>button{flex:1;min-height:60px;padding:0;border:0;background:none;color:var(--text);text-align:start;font:inherit;cursor:pointer}
.pu-ai>:last-child:not(:first-child){margin-bottom:14px}
.pu-cost{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:18px;background:rgba(255,90,70,.08);border:1px solid rgba(255,120,90,.25)}
.pu-cost p{color:#ffc2b3;font-size:14.5px;line-height:1.45}
.pu ol{margin:0;padding:0;list-style:none;counter-reset:s;display:flex;flex-direction:column;gap:16px}
.pu li{position:relative;padding-inline-start:42px;counter-increment:s;text-align:start}
.pu li::before{
  content:counter(s);position:absolute;inset-inline-start:0;top:0;width:28px;height:28px;
  border-radius:50%;background:rgba(255,255,255,.1);text-align:center;font-size:14px;font-weight:600;line-height:28px;
}
.pu li .jv-reset{margin-top:10px}
.pu form{display:flex;gap:10px;flex-wrap:wrap}.pu form .jv-reset{width:auto;padding:0 22px}
.pu input[type=password]{
  flex:1 1 180px;min-width:0;height:50px;padding:0 16px;
  border:1px solid var(--edge);border-radius:25px;background:#140607;color:var(--text);font:inherit;
}
.pu progress{width:100%;height:8px;border-radius:999px;accent-color:var(--acc)}
.pu-check{display:flex;gap:14px;align-items:center;min-height:56px;cursor:pointer}

/* Custom Material 3 Toggle Switch */
.ps-switch{
  appearance:none;-webkit-appearance:none;flex:none;position:relative;
  width:50px;height:28px;margin:0;border-radius:999px;
  border:1.5px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);
  cursor:pointer;transition:background .22s ease,border-color .22s ease;
}
.ps-switch::after{
  content:"";position:absolute;top:3px;inset-inline-start:3px;
  width:19px;height:19px;border-radius:50%;background:#d8c4c0;
  transition:transform .22s cubic-bezier(.22,1,.36,1),background .22s ease;
}
.ps-switch:checked{
  background:var(--acc);border-color:var(--acc);
}
.ps-switch:checked::after{
  background:#fff;transform:translateX(22px);
}
[dir="rtl"] .ps-switch:checked::after{
  transform:translateX(-22px);
}
`;
