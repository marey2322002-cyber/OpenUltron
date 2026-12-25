import { useEffect, useMemo, useRef, useState } from 'react';
import { ScanLine, X } from 'lucide-react';
import { cloudNames, pcKeys } from '../lib/brain';
import { readQr, type PhoneLink } from '../lib/phone';
import { dirOf, phoneStrings, type UiLang } from '../lib/phoneI18n';
import { linkCode, parseTailnetAddress, qr, readLinkCode } from '../lib/qr';
import { CAM_CSS, openCam } from './PhoneVision';

/** On the PC: the code the phone scans. Dark on white, with the quiet border readers need. */
export function LinkQr({ address, pairKey }: { address: string; pairKey: string }) {
  const path = useMemo(() => {
    try {
      return qr(linkCode(address, pairKey))
        .flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')))
        .join('');
    } catch {
      return '';
    }
  }, [address, pairKey]);
  if (!path) return null;
  return (
    <svg
      viewBox="0 0 45 45"
      role="img"
      aria-label="QR code that links your phone"
      shapeRendering="crispEdges"
      style={{ width: 220, maxWidth: '100%', borderRadius: 12, background: '#fff' }}
    >
      <path d={path} fill="#000" />
    </svg>
  );
}

/** Validate a manually typed PC link using the same https + *.ts.net rule as the QR code. */
export function validateManualLink(
  addressRaw: string,
  keyRaw: string,
  uiLang: UiLang = 'en',
): { address: string; key: string } | { error: string } {
  const t = phoneStrings(uiLang);
  const address = parseTailnetAddress(addressRaw);
  if (!address) return { error: t.badTailnetError };
  const key = keyRaw.trim();
  if (!key) return { error: t.emptyPairKeyError };
  return { address, key };
}

/** On the phone: run alone, or linked to the PC. */
export function PhoneLinkSettings(p: {
  link: PhoneLink;
  linked: boolean;
  onChange: (l: PhoneLink) => void;
  onSave: (l: PhoneLink) => void;
  onScan: () => void;
  onForget: () => void;
  uiLang?: UiLang;
}) {
  const { link } = p;
  const ui: UiLang = p.uiLang ?? 'en';
  const t = phoneStrings(ui);
  const paired = !!(link.address && link.key);
  const clouds = cloudNames(link);
  const pc = pcKeys();
  const hasPcKeys = (['nvidia', 'openrouter', 'google', 'claude', 'openai'] as const).some((k) => !!pc[k]) || !!pc.other;
  const [linkError, setLinkError] = useState('');
  const field = (k: 'address' | 'key') => ({
    value: link[k],
    onChange: (e: { target: { value: string } }) => {
      setLinkError('');
      p.onChange({ ...link, [k]: e.target.value });
    },
  });
  const saveManual = () => {
    const res = validateManualLink(link.address, link.key, ui);
    if ('error' in res) return setLinkError(res.error);
    setLinkError('');
    p.onSave({ ...link, ...res });
  };
  return (
    <>
      <div className="ph-tabs pl-mode" role="group" aria-label={t.howUltronRuns}>
        <button type="button" aria-pressed={link.standalone} onClick={() => p.onSave({ ...link, standalone: true })}>
          {t.modeStandalone}
        </button>
        <button type="button" aria-pressed={!link.standalone} onClick={() => p.onSave({ ...link, standalone: false })}>
          {t.modeLinkedPc}
        </button>
      </div>
      {link.standalone ? (
        <p className="jv-hint">{t.runsAloneHint}</p>
      ) : (
        <>
          <p className="jv-hint" role="status">
            {p.linked
              ? t.linkedStatus(link.address.replace('https://', ''))
              : paired
                ? t.pcNotAnsweringHint
                : t.scanInstructionsHint}
          </p>
          <button type="button" className="jv-reset jv-go" onClick={p.onScan}>
            <ScanLine size={18} aria-hidden /> {paired ? t.scanNewCode : t.scanQrCode}
          </button>
          <details className="ps-details">
            <summary>{t.typeItInstead}</summary>
            <div className="ps-details-body">
              <label className="ps-field">
                <span>{t.pcAddressLabel}</span>
                <input {...field('address')} dir="ltr" placeholder="https://my-pc.tail1234.ts.net" autoCapitalize="none" />
              </label>
              <label className="ps-field">
                <span>{t.pairingKeyLabel}</span>
                <input type="password" dir="ltr" {...field('key')} />
              </label>
              <button type="button" className="jv-reset" onClick={saveManual}>
                {t.saveAndConnect}
              </button>
              {linkError && (
                <p className="jv-hint" role="alert">
                  {linkError}
                </p>
              )}
            </div>
          </details>
          {paired && (
            <button type="button" className="jv-reset" onClick={p.onForget}>
              {t.forgetPcBtn}
            </button>
          )}
        </>
      )}
      <p className="jv-hint">
        {clouds.length ? t.withoutPcClouds(clouds.join(', '), hasPcKeys) : t.withoutPcNeedKey}
      </p>
    </>
  );
}

/** Any other AI with an OpenAI-style address. It stays off until you switch it on, because it may cost you. */
export function OtherAi({
  link,
  onChange,
  onSave,
  uiLang = 'en',
}: {
  link: PhoneLink;
  onChange: (l: PhoneLink) => void;
  onSave: (l: PhoneLink) => void;
  uiLang?: UiLang;
}) {
  const t = phoneStrings(uiLang);
  const [saved, setSaved] = useState(false);
  const field = (k: 'cloudBase' | 'cloudKey' | 'cloudModel') => ({
    value: link[k],
    onChange: (e: { target: { value: string } }) => (setSaved(false), onChange({ ...link, [k]: e.target.value })),
  });
  return (
    <>
      <p className="jv-hint">{t.otherAiIntro}</p>
      <label className="ps-field">
        <span>{t.apiKeyLabel}</span>
        <input type="password" dir="ltr" {...field('cloudKey')} autoComplete="off" />
      </label>
      <label className="ps-field">
        <span>{t.modelLabel}</span>
        <input dir="ltr" {...field('cloudModel')} autoCapitalize="none" />
      </label>
      <label className="ps-field">
        <span>{t.apiAddressLabel}</span>
        <input dir="ltr" {...field('cloudBase')} autoCapitalize="none" />
      </label>
      <button type="button" className="jv-reset jv-go" onClick={() => (onSave(link), setSaved(true))}>
        {t.saveBtn}
      </button>
      <p className="jv-hint" role="status">
        {saved ? t.savedPrefix : ''}
        {t.otherAiCostHint}
      </p>
    </>
  );
}

/** On the phone: point the back camera at the PC's code. Links only after you say yes. */
export function PhoneScan({
  onLink,
  onExit,
  uiLang = 'en',
}: {
  onLink: (l: { address: string; key: string }) => void;
  onExit: () => void;
  uiLang?: UiLang;
}) {
  const t = phoneStrings(uiLang);
  const dir = dirOf(uiLang);
  const video = useRef<HTMLVideoElement>(null);
  const [found, setFound] = useState<{ address: string; key: string } | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (found) return;
    let dead = false;
    let stream: MediaStream | null = null;
    void (async () => {
      try {
        const s = await openCam('back');
        if (dead) return s.getTracks().forEach((tr) => tr.stop());
        stream = s;
        const v = video.current!;
        v.srcObject = s;
        await v.play();
        while (!dead) {
          const text = await readQr(v);
          if (dead) return;
          if (text) {
            const l = readLinkCode(text);
            if (l) return setFound(l);
            setNote(t.notUltronQr);
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch (e) {
        if (!dead) setNote((e as Error).name === 'NotAllowedError' ? t.cameraPermDenied : t.scannerFailed);
      }
    })();
    return () => {
      dead = true;
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [found, t]);

  return (
    <div className="pv pl-scan" dir={dir} lang={uiLang} role="dialog" aria-label={t.scanDialogLabel}>
      <video ref={video} className="pv-cam" muted playsInline />
      <div className="pv-frame" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <header className="pv-top">
        <button type="button" className="ph-ico" onClick={onExit} aria-label={t.closeScanner}>
          <X size={24} />
        </button>
        <b>{t.scanHeader}</b>
      </header>
      {found ? (
        <section className="pl-ask" role="alertdialog" aria-label={t.linkConfirmAria}>
          <div className="ph-handle" aria-hidden />
          <h3>{t.linkConfirmTitle}</h3>
          <p dir="ltr">{found.address.replace('https://', '')}</p>
          <p>{t.linkConfirmBody}</p>
          <button type="button" className="jv-reset jv-go" onClick={() => onLink(found)}>
            {t.yesLinkIt}
          </button>
          <button type="button" className="jv-reset" onClick={onExit}>
            {t.noBtn}
          </button>
        </section>
      ) : (
        note && (
          <p className="pv-note" role="status">
            {note}
          </p>
        )
      )}
      <style>{CAM_CSS + CSS}</style>
    </div>
  );
}

const CSS = `
.pl-scan{z-index:14}
.pl-scan .pv-top{min-height:56px;font-weight:600;font-size:17px;color:#fff}
.pl-scan .pv-frame{inset:0;margin:auto;width:70vw;height:70vw;max-width:330px;max-height:330px}
.pl-ask{
  position:absolute;left:14px;right:14px;bottom:max(env(safe-area-inset-bottom),14px);z-index:4;
  max-width:560px;margin-inline:auto;display:flex;flex-direction:column;gap:12px;
  padding:14px 22px 22px;border-radius:30px;border:1px solid var(--edge);
  background:linear-gradient(180deg,#1f0c0d,#140607);color:var(--text);
  box-shadow:0 16px 44px rgba(0,0,0,.65);
}
.pl-ask h3{margin:0;font-size:22px;font-weight:600;letter-spacing:-.01em}
[dir="rtl"] .pl-ask h3{letter-spacing:0}
.pl-ask p{margin:0;line-height:1.48;overflow-wrap:anywhere}.pl-ask p+p{color:var(--muted)}
.pl-ask .jv-reset{
  height:52px;border-radius:26px;border:1px solid var(--edge);background:rgba(255,255,255,.04);
  color:var(--text);font:600 15.5px/1 "Geist Variable","Noto Sans Arabic",sans-serif;cursor:pointer;
}
.pl-ask .jv-go{
  border-color:color-mix(in srgb,var(--acc) 80%,transparent);
  background:linear-gradient(145deg,color-mix(in srgb,var(--acc) 82%,var(--warm)),color-mix(in srgb,var(--acc) 75%,#100));
  color:#fff;
}
.ps-details{border:1px solid var(--edge);border-radius:20px;background:rgba(255,255,255,.03);padding:12px 16px}
.ps-details summary{cursor:pointer;font-weight:500;color:var(--text);padding:4px 0}
.ps-details-body{display:flex;flex-direction:column;gap:14px;margin-top:12px}
`;
