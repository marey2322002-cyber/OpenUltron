import { onBackButtonPress } from '@tauri-apps/api/app';
import '@fontsource-variable/geist';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Activity,
  ArrowUp,
  Camera,
  Cpu,
  Crosshair,
  Globe,
  LayoutDashboard,
  MessageSquareText,
  Mic,
  Monitor,
  Orbit,
  PersonStanding,
  RotateCcw,
  Settings2,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { openKeyPage } from '../lib/brain';
import { dirOf, greetingText, phoneStrings, type UiLang } from '../lib/phoneI18n';
import { allowPilot } from '../lib/pilot';

/**
 * The Android face of Ultron:
 * - Living reactive core (Orb or Humanoid)
 * - Native bottom navigation (Core, Chat, Dashboard, Settings)
 * - Floating glass command dock (Vision, Pilot, Voice/Text input)
 * - Complete English (LTR) & Arabic (RTL) support and responsive phone/tablet/landscape layouts.
 * Only UI/UX lives here: UltronPage owns the AI brain, voice engine, and Pilot state.
 */
type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';
type Line = { role: 'user' | 'ultron' | 'system'; text: string };
export type Sheet = 'chat' | 'dashboard' | 'activity' | 'pc';

/** Android's back button closes the top layer (settings, sheet, camera) before leaving the app. */
export function useBack(open: boolean, closeTop: () => void) {
  const close = useRef(closeTop);
  close.current = closeTop;
  useEffect(() => {
    if (!open) return; // nothing to close: Android leaves the app as usual
    const listener = onBackButtonPress(() => close.current());
    return () => void listener.then((l) => l.unregister()).catch(() => undefined);
  }, [open]);
}

export function PhoneHud(p: {
  phase: Phase;
  linked: boolean;
  local: boolean; // Gemma, on this phone, is answering
  uiLang?: UiLang;
  onUiLang?: (lang: UiLang) => void;
  brainLabel?: string;
  log: Line[];
  heard: string;
  callMe: string;
  look: 'orb' | 'humanoid';
  waking: boolean; // the humanoid is loading
  update: boolean; // a new version is out: a dot on Settings
  vision: boolean;
  pilot: boolean;
  pilotCard: 'old' | 'off' | 'ready' | null; // the pop-up at every switch-on
  onPilot: () => void;
  onPilotCard: (next: 'close' | 'start' | 'coffee') => void;
  draft: string;
  orb: ReactNode;
  activity: ReactNode;
  pc: ReactNode;
  sheet: Sheet | null;
  onSheet: (s: Sheet | null) => void;
  onLook: () => void;
  onVision: () => void;
  onSettings: () => void;
  onCore: () => void;
  onDraft: (s: string) => void;
  onAsk: (s: string) => void;
  onNewChat?: () => void;
}) {
  const { phase, log } = p;
  const ui: UiLang = p.uiLang ?? 'en';
  const dir = dirOf(ui);
  const t = phoneStrings(ui);

  const chatRef = useRef<HTMLDivElement>(null);
  const [talked, setTalked] = useState(false); // since opening: old history isn't a headline
  useEffect(() => {
    if (phase === 'thinking' || phase === 'speaking') setTalked(true);
  }, [phase]);
  useEffect(() => {
    if (p.sheet === 'chat') {
      chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [p.sheet, log]);

  const last = log[log.length - 1];
  const reply = [...log].reverse().find((l) => l.role === 'ultron' && l.text)?.text ?? '';
  const asked = [...log].reverse().find((l) => l.role === 'user')?.text ?? '';
  const waiting = phase === 'thinking' && !(last?.role === 'ultron' && last.text);
  const head = p.heard || (waiting ? asked : talked && reply ? reply : p.vision ? '' : greetingText(p.callMe, ui));
  const size = head.length < 70 ? 'l' : head.length < 190 ? 'm' : 's';
  const state = {
    idle: t.stateIdle,
    listening: t.stateListening,
    thinking: p.local ? t.stateThinkingLocal : t.stateThinking,
    speaking: t.stateSpeaking,
  }[phase];
  const busy = phase === 'thinking' || phase === 'speaking';
  const typed = !!p.draft.trim();
  const note = last?.role === 'system' ? last.text : p.waking ? t.wakingHumanoid : '';

  const isChat = p.sheet === 'chat';
  const isDash = p.sheet === 'dashboard' || p.sheet === 'activity' || p.sheet === 'pc';
  const chatCount = log.filter((l) => l.role !== 'system').length;
  const connText = p.linked ? t.linkedPc : p.local ? t.onDeviceAi : t.standalone;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!typed) return;
    p.onAsk(p.draft.trim());
    p.onDraft('');
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <div className={`ph ${p.vision ? 'ph-seeing' : ''} ${p.sheet ? 'ph-sheet-open' : ''}`} dir={dir} lang={ui} data-dir={dir}>
      <style>{CSS}</style>
      <div className="ph-aura" aria-hidden />

      {/* Top App Bar */}
      <header className="ph-top">
        <div className="ph-id">
          <b>{t.brand}</b>
          <span className={p.linked ? 'on' : p.local ? 'local' : ''}>{connText}</span>
        </div>
        <div className="ph-top-actions">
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
          <button
            type="button"
            className={`ph-ico ${p.look === 'humanoid' ? 'ph-ico-subtle' : ''}`}
            onClick={p.onLook}
            aria-label={p.look === 'orb' ? t.showHumanoid : t.showOrb}
          >
            {p.look === 'orb' ? <PersonStanding size={21} /> : <Orbit size={21} />}
          </button>
          <button
            type="button"
            className={`ph-ico ${p.update ? 'ph-dot' : ''}`}
            onClick={p.onSettings}
            aria-label={p.update ? t.settingsReadyUpdate : t.settingsLabel}
          >
            <Settings2 size={21} />
          </button>
        </div>
      </header>

      {/* Main Core HUD Stage */}
      <main className="ph-stage" aria-hidden={!!p.sheet}>
        <button
          type="button"
          className="ph-core"
          onClick={p.onCore}
          aria-label={phase === 'idle' ? t.startTalking : phase === 'listening' ? t.stopListening : t.interrupt}
        >
          <svg viewBox="0 0 400 400" aria-hidden>
            <circle cx="200" cy="200" r="192" strokeWidth="5" strokeDasharray="1.2 8.8" />
            <circle cx="200" cy="200" r="181" strokeWidth="1" strokeDasharray="4 14" opacity=".45" />
            <circle cx="200" cy="200" r="172" strokeWidth="2" strokeDasharray="120 1000" className="arc" />
          </svg>
          {p.orb}
        </button>

        <div className="ph-stage-body">
          {(head || note) && (
            <section className="ph-say" aria-live="polite">
              <div className={`ph-state-pill ph-state-${phase}`}>
                <i className="ph-pulse-dot" aria-hidden />
                <p className="ph-state">{state}</p>
              </div>
              {head && (
                <p className={`ph-head ph-${size} ${waiting ? 'ph-wait' : ''}`} dir="auto">
                  {head}
                </p>
              )}
              {note && (
                <p className="ph-note" role="status" dir="auto">
                  {note}
                </p>
              )}
            </section>
          )}

          {!talked && !p.vision && (
            <div className="ph-ideas" role="region" aria-label={t.quickControlsTitle}>
              <button type="button" className="ph-chip-accent" onClick={p.onVision}>
                <Camera size={16} aria-hidden /> {t.askCameraIdea}
              </button>
              <button type="button" className={`ph-chip-accent ${p.pilot ? 'on' : ''}`} onClick={p.onPilot}>
                <Crosshair size={16} aria-hidden /> {t.pilotIdea}
              </button>
              {t.ideas.map(([label, prompt]) => (
                <button type="button" key={label} onClick={() => p.onAsk(prompt)}>
                  <Sparkles size={14} aria-hidden /> {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Redesigned Chat & Dashboard Surface Panel (above dock so user can chat seamlessly) */}
      {p.sheet && (
        <div className="ph-panel-wrap" onClick={() => p.onSheet(null)}>
          <section
            className="ph-panel"
            role="dialog"
            aria-label={isChat ? t.chatTitle : t.dashboardTitle}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ph-handle" aria-hidden />
            <header className="ph-panel-head">
              {isChat ? (
                <div className="ph-panel-title">
                  <MessageSquareText size={20} aria-hidden />
                  <h2>{t.chatTitle}</h2>
                  {chatCount > 0 && <span className="ph-count">{chatCount}</span>}
                </div>
              ) : (
                <div className="ph-tabs" role="tablist" aria-label={t.dashboardTitle}>
                  {(['dashboard', 'pc', 'activity'] as const).map((tab) => (
                    <button
                      type="button"
                      key={tab}
                      role="tab"
                      aria-selected={p.sheet === tab}
                      onClick={() => p.onSheet(tab)}
                    >
                      {{ dashboard: t.tabOverview, pc: t.tabPc, activity: t.tabActivity }[tab]}
                    </button>
                  ))}
                </div>
              )}
              <div className="ph-panel-actions">
                {isChat && chatCount > 0 && p.onNewChat && (
                  <button type="button" className="ph-pill-btn" onClick={p.onNewChat} title={t.newChat}>
                    <RotateCcw size={15} aria-hidden />
                    <span>{t.newChat}</span>
                  </button>
                )}
                <button type="button" className="ph-ico" onClick={() => p.onSheet(null)} aria-label={t.close}>
                  <X size={21} />
                </button>
              </div>
            </header>

            <div className="ph-body" ref={chatRef} role="tabpanel">
              {isChat &&
                (log.length ? (
                  <div className="ph-chat-list">
                    {log.map((l, i) =>
                      l.role === 'system' ? (
                        <p key={i} className="ph-msg-sys" dir="auto">
                          {l.text}
                        </p>
                      ) : (
                        <article key={i} className={`ph-bubble ph-bubble-${l.role}`}>
                          <span className="ph-bubble-role">{l.role === 'user' ? t.roleUser : t.roleUltron}</span>
                          <p dir="auto">
                            {l.text || (
                              <span className="ph-typing" aria-label={t.stateThinking}>
                                <i />
                                <i />
                                <i />
                              </span>
                            )}
                          </p>
                        </article>
                      ),
                    )}
                  </div>
                ) : (
                  <div className="ph-empty-box">
                    <div className="ph-empty-ico" aria-hidden>
                      <MessageSquareText size={28} />
                    </div>
                    <b>{t.emptyChat}</b>
                    <p>{t.emptyChatSub}</p>
                    <div className="ph-empty-chips">
                      {t.ideas.map(([label, prompt]) => (
                        <button type="button" key={label} onClick={() => p.onAsk(prompt)}>
                          <Sparkles size={14} aria-hidden /> {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

              {p.sheet === 'dashboard' && (
                <div className="ph-dash">
                  {/* System Status Hero Card */}
                  <section className="ph-card" aria-label={t.statusCardTitle}>
                    <h3 className="ph-card-title">
                      <Cpu size={17} aria-hidden /> {t.statusCardTitle}
                    </h3>
                    <div className="ph-stat-grid">
                      <div className="ph-stat-item">
                        <small>{t.statusConnection}</small>
                        <b className={p.linked ? 'ok' : ''}>{connText}</b>
                      </div>
                      <div className="ph-stat-item">
                        <small>{t.statusBrain}</small>
                        <b>{p.brainLabel || (p.linked ? t.linkedPc : p.local ? 'Gemma' : t.standalone)}</b>
                      </div>
                      <div className="ph-stat-item">
                        <small>{t.statusPilot}</small>
                        <b className={p.pilot ? 'ok' : ''}>{p.pilot ? t.pilotActive : t.pilotStandby}</b>
                      </div>
                      <div className="ph-stat-item">
                        <small>{t.statusLook}</small>
                        <b>{p.look === 'humanoid' ? t.lookHumanoidShort : t.lookOrbShort}</b>
                      </div>
                    </div>
                  </section>

                  {/* Quick Control Tiles */}
                  <section className="ph-card" aria-label={t.quickControlsTitle}>
                    <h3 className="ph-card-title">{t.quickControlsTitle}</h3>
                    <div className="ph-tile-grid">
                      <button
                        type="button"
                        className={`ph-tile ${p.vision ? 'on' : ''}`}
                        onClick={() => (p.onSheet(null), p.onVision())}
                      >
                        <Camera size={20} aria-hidden />
                        <b>{t.visionAction}</b>
                        <small>{p.vision ? t.visionActiveSub : t.visionIdleSub}</small>
                      </button>
                      <button type="button" className={`ph-tile ${p.pilot ? 'on' : ''}`} onClick={p.onPilot}>
                        <Crosshair size={20} aria-hidden />
                        <b>{t.pilotAction}</b>
                        <small>{p.pilot ? t.pilotActiveSub : t.pilotIdleSub}</small>
                      </button>
                      <button
                        type="button"
                        className="ph-tile"
                        onClick={() => (p.onLook(), p.onSheet(null))}
                      >
                        {p.look === 'orb' ? <PersonStanding size={20} aria-hidden /> : <Orbit size={20} aria-hidden />}
                        <b>{t.lookAction}</b>
                        <small>{p.look === 'orb' ? t.showHumanoid : t.showOrb}</small>
                      </button>
                      <button
                        type="button"
                        className="ph-tile"
                        onClick={() => (p.onSheet(null), p.onSettings())}
                      >
                        <Monitor size={20} aria-hidden />
                        <b>{t.pcSyncAction}</b>
                        <small>{t.openPcSettings}</small>
                      </button>
                    </div>
                  </section>

                  {/* PC Vitals Card */}
                  <section className="ph-card" aria-label={t.pcVitalsTitle}>
                    <h3 className="ph-card-title">
                      <Monitor size={17} aria-hidden /> {t.pcVitalsTitle}
                    </h3>
                    <div className="ph-card-inner">{p.pc}</div>
                  </section>

                  {/* Recent Activity Card */}
                  <section className="ph-card" aria-label={t.activityTitle}>
                    <h3 className="ph-card-title">
                      <Activity size={17} aria-hidden /> {t.activityTitle}
                    </h3>
                    <div className="ph-card-inner">{p.activity}</div>
                  </section>
                </div>
              )}

              {p.sheet === 'pc' && <div className="ph-card ph-card-pad">{p.pc}</div>}
              {p.sheet === 'activity' && <div className="ph-card ph-card-pad">{p.activity}</div>}
            </div>
          </section>
        </div>
      )}

      {/* Bottom Dock + Primary Navigation Bar */}
      <div className="ph-bottom">
        <form className={`ph-dock ph-dock-${phase}`} onSubmit={submit}>
          <button
            type="button"
            className={`ph-ico ${p.vision ? 'on' : ''}`}
            onClick={() => (p.sheet && p.onSheet(null), p.onVision())}
            aria-pressed={p.vision}
            aria-label={p.vision ? t.closeCamera : t.openCamera}
          >
            <Camera size={21} />
          </button>
          <button
            type="button"
            className={`ph-ico ${p.pilot ? 'on' : ''}`}
            onClick={p.onPilot}
            aria-pressed={p.pilot}
            aria-label={p.pilot ? t.pilotOff : t.pilotOn}
          >
            <Crosshair size={21} />
          </button>
          <label className="sr-only" htmlFor="ph-input">
            {t.messageUltron}
          </label>
          <input
            id="ph-input"
            dir="auto"
            value={p.draft}
            onChange={(e) => p.onDraft(e.target.value)}
            placeholder={p.pilot ? t.placeholderPilot : p.vision ? t.placeholderVision : t.placeholderAsk}
            autoComplete="off"
            enterKeyHint="send"
          />
          {typed ? (
            <button type="submit" className="ph-go" aria-label={t.send}>
              <ArrowUp size={23} />
            </button>
          ) : (
            <button
              type="button"
              className="ph-go"
              onClick={p.onCore}
              aria-label={busy ? t.stop : phase === 'listening' ? t.stopListening : t.talk}
            >
              {busy ? (
                <Square size={18} fill="currentColor" />
              ) : phase === 'listening' ? (
                <span className="ph-bars" aria-hidden>
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <Mic size={23} />
              )}
            </button>
          )}
        </form>

        {!p.vision && (
          <nav className="ph-nav" aria-label={t.navLabel}>
            <button
              type="button"
              className={`ph-nav-item ${!p.sheet ? 'on' : ''}`}
              aria-current={!p.sheet ? 'page' : undefined}
              onClick={() => p.onSheet(null)}
            >
              <span className="ph-nav-pill">
                <Orbit size={20} aria-hidden />
              </span>
              <small>{t.navCore}</small>
            </button>
            <button
              type="button"
              className={`ph-nav-item ${isChat ? 'on' : ''}`}
              aria-current={isChat ? 'page' : undefined}
              onClick={() => p.onSheet(isChat ? null : 'chat')}
            >
              <span className="ph-nav-pill">
                <MessageSquareText size={20} aria-hidden />
                {chatCount > 0 && !isChat && <em className="ph-nav-badge">{chatCount > 99 ? '99+' : chatCount}</em>}
              </span>
              <small>{t.navChat}</small>
            </button>
            <button
              type="button"
              className={`ph-nav-item ${isDash ? 'on' : ''}`}
              aria-current={isDash ? 'page' : undefined}
              onClick={() => p.onSheet(isDash ? null : 'dashboard')}
            >
              <span className="ph-nav-pill">
                <LayoutDashboard size={20} aria-hidden />
              </span>
              <small>{t.navDashboard}</small>
            </button>
            <button
              type="button"
              className="ph-nav-item"
              onClick={p.onSettings}
              aria-label={p.update ? t.settingsReadyUpdate : t.navSettings}
            >
              <span className={`ph-nav-pill ${p.update ? 'ph-dot' : ''}`}>
                <Settings2 size={20} aria-hidden />
              </span>
              <small>{t.navSettings}</small>
            </button>
          </nav>
        )}
      </div>

      {/* Pilot Dialog */}
      {p.pilotCard && (
        <div className="ph-scrim" onClick={() => p.onPilotCard('close')}>
          <section
            className="ph-sheet ph-pilot"
            role="dialog"
            aria-modal="true"
            aria-label={t.pilotAction}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ph-handle" aria-hidden />
            <header>
              <div className="ph-pilot-title">
                <span className="ph-pilot-badge" aria-hidden>
                  <Crosshair size={20} />
                </span>
                <h2>{t.pilotHeadline}</h2>
              </div>
              <button type="button" className="ph-ico" onClick={() => p.onPilotCard('close')} aria-label={t.close}>
                <X size={21} />
              </button>
            </header>
            <p>{t.pilotSupportBody}</p>
            <div className="ph-give">
              <button type="button" onClick={() => void openKeyPage('star')}>
                {t.giveStar}
              </button>
              <button type="button" onClick={() => p.onPilotCard('coffee')}>
                {t.giveCoffee}
              </button>
            </div>
            {p.pilotCard === 'old' ? (
              <p className="ph-alert-box">{t.pilotOldAndroid}</p>
            ) : p.pilotCard === 'off' ? (
              <>
                <p>
                  {t.pilotAllowPrefix}
                  <b>{t.pilotAllowName}</b>
                  {t.pilotAllowSuffix}
                </p>
                <p className="ph-fine">{t.pilotRestrictedHint}</p>
                <button
                  type="button"
                  className="ph-start"
                  onClick={() => (p.onPilotCard('close'), void allowPilot())}
                >
                  {t.openAndroidSettings}
                </button>
              </>
            ) : (
              <>
                <p className="ph-fine">{t.pilotSafetyFine}</p>
                <button type="button" className="ph-start" onClick={() => p.onPilotCard('start')}>
                  {t.startPilot}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

const CSS = `
.jv-phone{
  --text:#fff5f2;
  --muted:#c9aba6;
  --surface:#140708;
  --surface-2:#1e0c0d;
  --surface-3:#281113;
  --glass:rgba(30,11,12,.72);
  --edge:rgba(255,255,255,.12);
  --edge-strong:rgba(255,255,255,.22);
  --warm:#ff9a5a;
  --ok:#4be08a;
  --spring:cubic-bezier(.22,1,.36,1);
  --font-ui:"Geist Variable","Noto Sans Arabic","Segoe UI",Roboto,system-ui,sans-serif;
  background:#060203;
  font-family:var(--font-ui);
  -webkit-tap-highlight-color:transparent;
}
.jv-phone .jv-splash .jv-brand{font:300 30px/1 var(--font-ui);letter-spacing:.34em;margin-right:-.34em}
.jv-phone .jv-splash .jv-sub{font-family:var(--font-ui)}
.jv-phone button{transition:transform .16s var(--spring),background .2s ease,border-color .2s ease,opacity .15s ease}
.jv-phone button:active:not(:disabled){transform:scale(.96);opacity:.86}
.jv-phone .jv-grid{display:none}

.ph{
  position:absolute;
  inset:0;
  z-index:1;
  display:flex;
  flex-direction:column;
  padding-top:max(env(safe-area-inset-top),28px);
  padding-bottom:max(env(safe-area-inset-bottom),10px);
  padding-inline:max(env(safe-area-inset-left),0px) max(env(safe-area-inset-right),0px);
  font-family:var(--font-ui);
}
.ph>*{position:relative}

/* Ambient reactive aura */
.ph-aura{position:absolute!important;inset:0;z-index:-1;pointer-events:none;overflow:hidden;transition:opacity .7s ease;opacity:.58}
.ph-aura::before,.ph-aura::after{
  content:"";position:absolute;width:130vw;height:60vh;left:-15vw;bottom:-30vh;border-radius:50%;will-change:transform;
  background:radial-gradient(closest-side,color-mix(in srgb,var(--acc) 58%,transparent),transparent);
  animation:ph-drift 13s ease-in-out infinite alternate;
}
.ph-aura::after{
  width:92vw;height:44vh;left:32vw;bottom:-24vh;
  background:radial-gradient(closest-side,color-mix(in srgb,var(--warm) 40%,transparent),transparent);
  animation:ph-drift 9s ease-in-out infinite alternate-reverse;
}
.jv-listening .ph-aura,.jv-speaking .ph-aura{opacity:.95}
.jv-thinking .ph-aura{opacity:.85}
.jv-thinking .ph-aura::before,.jv-thinking .ph-aura::after{animation-duration:2.4s}
@keyframes ph-drift{from{transform:translate3d(-7%,4%,0) scale(1)}to{transform:translate3d(9%,-7%,0) scale(1.12)}}
.jv-look-humanoid .ph-aura{opacity:.32}

/* Top App Bar */
.ph-top{
  flex:none;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  width:100%;
  max-width:720px;
  margin-inline:auto;
  padding:6px 14px 8px 18px;
}
[dir="rtl"].ph .ph-top,[dir="rtl"] .ph-top{padding:6px 18px 8px 14px}
.ph-id{flex:1;min-width:0}
.ph-id b{display:block;font-weight:600;font-size:15px;letter-spacing:.24em;color:var(--text)}
[dir="rtl"] .ph-id b{letter-spacing:0;font-size:18px;font-weight:700}
.ph-id span{display:inline-flex;align-items:center;gap:7px;margin-top:3px;font-size:12.5px;color:var(--muted)}
.ph-id span::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;border:1.5px solid var(--muted)}
.ph-id span.on::before{border-color:var(--ok);background:var(--ok);box-shadow:0 0 8px var(--ok)}
.ph-id span.local::before{border-color:var(--warm);background:var(--warm)}

.ph-top-actions{display:flex;align-items:center;gap:4px;flex:none}
.ph-lang-btn{
  display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 13px;
  border:1px solid var(--edge-strong);border-radius:999px;
  background:rgba(255,255,255,.07);color:var(--text);
  font:600 13px/1 var(--font-ui);cursor:pointer;
}
.ph-lang-btn:hover{background:rgba(255,255,255,.13)}

.ph-ico{
  flex:none;display:grid;place-items:center;width:48px;height:48px;padding:0;
  border:0;border-radius:50%;background:none;color:var(--text);cursor:pointer;
}
.ph-ico-subtle{background:rgba(255,255,255,.09)}
.ph-ico.on{background:var(--text);color:#1a0505;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.ph-dot{position:relative}
.ph-dot::after{
  content:"";position:absolute;top:9px;inset-inline-end:9px;width:9px;height:9px;border-radius:50%;
  background:color-mix(in srgb,var(--acc) 60%,var(--warm));box-shadow:0 0 0 2px #060203;
}

/* Main Stage */
.ph-stage{
  flex:1 1 auto;
  min-height:0;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  width:100%;
  max-width:720px;
  margin-inline:auto;
}
.ph-stage-body{
  flex:0 1 auto;
  min-height:0;
  width:100%;
  display:flex;
  flex-direction:column;
  align-items:center;
}

.ph-core{
  position:relative;
  align-self:center;
  flex:0 1 auto;
  display:block;
  width:clamp(148px,min(74vw,38dvh),310px);
  aspect-ratio:1;
  min-height:0;
  margin:auto 0 4px;
  padding:0;border:0;background:none;border-radius:50%;cursor:pointer;
}
.ph-core{isolation:isolate;overflow:visible}
.ph-core::before,.ph-core::after{
  content:"";position:absolute;pointer-events:none;border-radius:50%;
}
.ph-core::before{
  inset:-4%;z-index:0;
  background:conic-gradient(from 0deg,transparent 0 8%,color-mix(in srgb,var(--acc) 92%,#fff) 11%,transparent 16% 34%,var(--warm) 39%,transparent 45% 68%,color-mix(in srgb,var(--acc) 82%,#fff) 75%,transparent 82%);
  -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 1px));
  mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 1px));
  opacity:.48;filter:drop-shadow(0 0 5px var(--acc));animation:ph-orbit 22s linear infinite;
}
.ph-core::after{
  inset:5%;z-index:2;border:1px solid color-mix(in srgb,var(--acc) 26%,transparent);
  background:
    repeating-linear-gradient(0deg,transparent 0 7px,rgba(255,255,255,.035) 8px 9px),
    radial-gradient(circle at 50% 50%,transparent 52%,color-mix(in srgb,var(--acc) 12%,transparent) 100%);
  box-shadow:inset 0 0 24px color-mix(in srgb,var(--acc) 10%,transparent),0 0 20px color-mix(in srgb,var(--acc) 10%,transparent);
  opacity:.3;animation:ph-scan 9s linear infinite;
}
.ph-core .jv-canvas{position:absolute;inset:0;z-index:1;width:100%;height:100%}
.ph-core svg{z-index:3}
.jv-listening .ph-core::before,.jv-speaking .ph-core::before{
  opacity:.9;animation-duration:7s;filter:drop-shadow(0 0 9px var(--acc));
}
.jv-listening .ph-core::after,.jv-speaking .ph-core::after{opacity:.48;animation-duration:3.5s}
.jv-thinking .ph-core::before{
  opacity:1;animation-duration:2.8s;filter:drop-shadow(0 0 13px var(--warm));
}
.jv-thinking .ph-core::after{opacity:.58;animation-duration:1.8s;border-color:color-mix(in srgb,var(--warm) 45%,transparent)}
@keyframes ph-orbit{to{transform:rotate(360deg)}}
@keyframes ph-scan{0%{transform:rotate(0deg);background-position:0 0,center}100%{transform:rotate(-360deg);background-position:0 28px,center}}
.ph-core svg{
  pointer-events:none;position:absolute;inset:2%;width:96%;height:96%;
  fill:none;stroke:var(--acc);opacity:.38;animation:jv-rot 90s linear infinite;transition:opacity .5s;
}
.ph-core svg .arc{opacity:0;transition:opacity .4s;transform-origin:center;stroke:var(--warm);stroke-linecap:round}
.jv-listening .ph-core svg{opacity:.72}
.jv-thinking .ph-core svg{opacity:.85}
.jv-thinking .ph-core svg .arc{opacity:1;animation:jv-rot 1.25s linear infinite}
.jv-look-humanoid .ph-core{opacity:0;flex:1 1 auto;height:0;width:100%;aspect-ratio:auto}
.jv-look-humanoid .ph::after{
  content:"";position:absolute;inset:auto 0 0;height:54%;z-index:-1;
  background:linear-gradient(transparent,rgba(6,2,3,.94) 64%);pointer-events:none;
}

/* State badge + Headline */
.ph-say{
  flex:0 1 auto;min-height:0;width:100%;
  display:flex;flex-direction:column;align-items:center;
  padding:4px 22px 14px;margin-bottom:auto;text-align:center;
}
.jv-look-humanoid .ph-say{margin-bottom:0}
.ph-state-pill{
  display:inline-flex;align-items:center;gap:8px;
  padding:5px 13px;margin-bottom:10px;
  border:1px solid var(--edge);border-radius:999px;
  background:rgba(255,255,255,.05);
}
.ph-pulse-dot{
  width:7px;height:7px;border-radius:50%;background:var(--muted);transition:background .25s,box-shadow .25s;
}
.ph-state-listening .ph-pulse-dot,.ph-state-speaking .ph-pulse-dot{
  background:var(--acc);box-shadow:0 0 10px var(--acc);animation:ph-blink 1.1s ease-in-out infinite alternate;
}
.ph-state-thinking .ph-pulse-dot{background:var(--warm);box-shadow:0 0 10px var(--warm);animation:ph-blink .6s ease-in-out infinite alternate}
@keyframes ph-blink{from{opacity:.45;transform:scale(.85)}to{opacity:1;transform:scale(1.2)}}

.ph-state{margin:0;font-size:13px;font-weight:500;color:var(--muted)}
.jv-listening .ph-state,.jv-speaking .ph-state{color:color-mix(in srgb,var(--acc) 35%,#fff)}

.ph-head{
  margin:0;max-width:34ch;min-height:0;overflow-y:auto;overflow-wrap:anywhere;
  text-wrap:balance;font-weight:300;letter-spacing:-.02em;color:var(--text);
  scrollbar-width:none;animation:ph-up .45s var(--spring);
}
[dir="rtl"] .ph-head{letter-spacing:0;font-weight:400;line-height:1.42}
.ph-l{font-size:clamp(24px,6.8vw,32px);line-height:1.2}
.ph-m{font-size:clamp(19px,5.2vw,23px);line-height:1.34;letter-spacing:-.01em}
.ph-s{max-height:26dvh;font-size:17px;line-height:1.5;font-weight:400;letter-spacing:0;text-wrap:pretty}
.ph-wait{
  background:linear-gradient(100deg,rgba(255,243,240,.62) 35%,#fff 50%,rgba(255,243,240,.62) 65%) 0/260% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;animation:ph-shine 1.7s linear infinite;
}
@keyframes ph-shine{from{background-position:130% 0}to{background-position:-30% 0}}
@keyframes ph-up{from{opacity:0;transform:translateY(12px)}}
.ph-note{
  margin:12px 0 0;padding:10px 16px;border:1px solid var(--edge);border-radius:16px;
  background:var(--glass);font-size:13.5px;line-height:1.45;color:var(--text);max-width:92%;
}

/* Quick Action Chips */
.ph-ideas{
  flex:none;width:100%;display:flex;gap:8px;overflow-x:auto;
  padding:0 16px 12px;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding-inline:16px;
}
.ph-ideas::-webkit-scrollbar{display:none}
.ph-ideas button,.pv-asks button{
  flex:none;display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px;
  border:1px solid var(--edge);border-radius:999px;background:var(--glass);color:var(--text);
  font:450 14px/1 var(--font-ui);scroll-snap-align:start;cursor:pointer;white-space:nowrap;
  backdrop-filter:blur(14px);
}
.ph-ideas button svg{color:color-mix(in srgb,var(--acc) 70%,#fff);flex:none}
.ph-ideas .ph-chip-accent{border-color:color-mix(in srgb,var(--acc) 38%,var(--edge))}
.ph-ideas .ph-chip-accent.on{background:color-mix(in srgb,var(--acc) 26%,var(--surface-2));border-color:var(--acc)}

/* Elevated Chat & Dashboard Panel (sits cleanly above Dock & Bottom Nav) */
.ph-panel-wrap{
  position:absolute!important;
  inset:0 0 auto 0;
  bottom:0;
  z-index:4;
  display:flex;
  flex-direction:column;
  justify-content:flex-end;
  padding-bottom:calc(138px + max(env(safe-area-inset-bottom),6px));
  background:rgba(4,1,2,.72);
  backdrop-filter:blur(10px);
  animation:jv-fade .2s ease;
}
.ph-panel{
  display:flex;
  flex-direction:column;
  width:100%;
  max-width:720px;
  height:min(74dvh,calc(100dvh - 178px));
  margin-inline:auto;
  border-radius:28px 28px 22px 22px;
  border:1px solid var(--edge);
  background:linear-gradient(180deg,#1b0a0b,#120506);
  box-shadow:0 18px 50px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.14);
  animation:ph-panel-in .32s var(--spring);
  overflow:hidden;
}
@keyframes ph-panel-in{from{opacity:0;transform:translateY(28px) scale(.98)}}

.ph-handle{
  flex:none;align-self:center;width:40px;height:4px;margin:10px auto 2px;
  border-radius:999px;background:rgba(255,255,255,.22);
}
.ph-panel-head{
  flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:6px 10px 10px 16px;border-bottom:1px solid var(--edge);
}
[dir="rtl"] .ph-panel-head{padding:6px 16px 10px 10px}
.ph-panel-title{display:flex;align-items:center;gap:9px;min-width:0}
.ph-panel-title svg{color:color-mix(in srgb,var(--acc) 70%,#fff);flex:none}
.ph-panel-title h2{margin:0;font-size:18px;font-weight:600;color:var(--text)}
.ph-count{
  display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 7px;
  border-radius:999px;background:rgba(255,255,255,.1);font-size:12px;font-weight:600;color:var(--muted);
}
.ph-panel-actions{display:flex;align-items:center;gap:4px;flex:none}
.ph-pill-btn{
  display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px;
  border:1px solid var(--edge);border-radius:999px;background:rgba(255,255,255,.06);
  color:var(--text);font:500 13px/1 var(--font-ui);cursor:pointer;
}

.ph-tabs{display:inline-flex;padding:4px;border-radius:999px;background:rgba(255,255,255,.07);gap:2px}
.ph-tabs button{
  min-height:40px;padding:0 15px;border:0;border-radius:999px;background:none;
  color:var(--muted);font:500 14px/1 var(--font-ui);cursor:pointer;
}
.ph-tabs button[aria-selected=true],.ph-tabs button[aria-pressed=true]{
  background:var(--text);color:#1a0505;font-weight:600;box-shadow:0 2px 10px rgba(0,0,0,.25);
}

.ph-body{
  flex:1;min-height:0;overflow-y:auto;padding:14px 16px 18px;
  display:flex;flex-direction:column;gap:12px;overscroll-behavior:contain;
}

/* Redesigned Chat Bubbles */
.ph-chat-list{display:flex;flex-direction:column;gap:10px}
.ph-bubble{
  max-width:85%;padding:11px 15px;border-radius:20px;
  display:flex;flex-direction:column;gap:4px;
  animation:ph-up .24s var(--spring);
}
.ph-bubble-role{font-size:11.5px;font-weight:600;opacity:.72;letter-spacing:.02em}
.ph-bubble p{margin:0;font-size:15.5px;line-height:1.48;overflow-wrap:anywhere;white-space:pre-wrap}
.ph-bubble-user{
  align-self:flex-end;
  background:linear-gradient(145deg,color-mix(in srgb,var(--acc) 44%,#2a0b0d),color-mix(in srgb,var(--acc) 26%,#1a0708));
  border:1px solid color-mix(in srgb,var(--acc) 48%,transparent);
  color:var(--text);
  border-end-end-radius:6px;
}
.ph-bubble-ultron{
  align-self:flex-start;
  background:var(--surface-2);
  border:1px solid var(--edge);
  color:var(--text);
  border-end-start-radius:6px;
}
.ph-msg-sys{
  align-self:center;margin:2px 0;padding:6px 14px;border-radius:999px;
  background:rgba(255,255,255,.06);color:var(--muted);font-size:13px;text-align:center;max-width:92%;
}
.ph-typing{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 4px}
.ph-typing i{
  width:6px;height:6px;border-radius:50%;background:var(--muted);
  animation:ph-dot-bounce .9s ease-in-out infinite alternate;
}
.ph-typing i:nth-child(2){animation-delay:.2s}.ph-typing i:nth-child(3){animation-delay:.4s}
@keyframes ph-dot-bounce{from{opacity:.35;transform:translateY(2px)}to{opacity:1;transform:translateY(-3px)}}

.ph-empty-box{
  margin:auto 0;padding:24px 12px;display:flex;flex-direction:column;align-items:center;
  text-align:center;gap:8px;color:var(--muted);
}
.ph-empty-ico{
  display:grid;place-items:center;width:56px;height:56px;margin-bottom:4px;
  border-radius:18px;background:rgba(255,255,255,.06);border:1px solid var(--edge);
  color:color-mix(in srgb,var(--acc) 68%,#fff);
}
.ph-empty-box b{font-size:16.5px;font-weight:600;color:var(--text)}
.ph-empty-box p{margin:0;max-width:30ch;font-size:14px;line-height:1.45}
.ph-empty-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:10px}
.ph-empty-chips button{
  display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px;
  border:1px solid var(--edge);border-radius:999px;background:rgba(255,255,255,.06);
  color:var(--text);font:450 13.5px/1 var(--font-ui);cursor:pointer;
}
.ph-empty{margin:auto;max-width:28ch;text-align:center;font-size:14.5px;line-height:1.5;color:var(--muted);padding:16px 8px}

/* Redesigned Dashboard Cards */
.ph-dash{display:flex;flex-direction:column;gap:12px}
.ph-card{
  border:1px solid var(--edge);border-radius:22px;background:var(--surface-2);
  padding:14px 16px;display:flex;flex-direction:column;gap:12px;
}
.ph-card-pad{min-height:180px;justify-content:center}
.ph-card-title{
  margin:0;display:flex;align-items:center;gap:8px;
  font-size:14px;font-weight:600;color:var(--muted);letter-spacing:.01em;
}
.ph-card-title svg{color:color-mix(in srgb,var(--acc) 70%,#fff);flex:none}
.ph-stat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ph-stat-item{
  padding:10px 12px;border-radius:16px;background:rgba(255,255,255,.04);
  border:1px solid rgba(255,255,255,.06);display:flex;flex-direction:column;gap:3px;min-width:0;
}
.ph-stat-item small{font-size:12px;color:var(--muted)}
.ph-stat-item b{font-size:14px;font-weight:600;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ph-stat-item b.ok{color:var(--ok)}

.ph-tile-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ph-tile{
  display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:84px;
  padding:12px 14px;border:1px solid var(--edge);border-radius:18px;
  background:rgba(255,255,255,.04);color:var(--text);text-align:start;cursor:pointer;
}
.ph-tile svg{color:color-mix(in srgb,var(--acc) 72%,#fff);margin-bottom:2px}
.ph-tile.on{
  background:linear-gradient(145deg,color-mix(in srgb,var(--acc) 30%,var(--surface-2)),var(--surface-2));
  border-color:color-mix(in srgb,var(--acc) 65%,#fff);
}
.ph-tile b{font-size:14px;font-weight:600;line-height:1.25}
.ph-tile small{font-size:12px;line-height:1.3;color:var(--muted)}

.ph-card-inner .jv-meters{display:flex;flex-direction:column;gap:10px}
.ph-card-inner dl{
  display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:12px 0 0;
  padding-top:10px;border-top:1px solid var(--edge);font-size:13.5px;
}
.ph-card-inner dt{color:var(--muted)}
.ph-card-inner dd{margin:0;text-align:end;font-weight:500;color:var(--text)}
.ph-card-inner .jv-feed{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.ph-card-inner .jv-feed li{
  padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.04);
  border:1px solid rgba(255,255,255,.06);display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-size:13.5px;
}
.ph-card-inner .jv-feed li b{color:var(--text);font-weight:600}
.ph-card-inner .jv-feed li time{color:var(--muted);font-size:12px}
.ph-card-inner .jv-feed li span{grid-column:1/-1;color:var(--muted);overflow-wrap:anywhere;line-height:1.4}

/* Bottom Zone: Command Dock + Primary Navigation Bar */
.ph-bottom{
  position:relative;
  z-index:5;
  flex:none;
  display:flex;
  flex-direction:column;
  gap:8px;
  width:100%;
  max-width:720px;
  margin-inline:auto;
  padding:0 12px;
}
.ph-dock{
  position:relative;
  flex:none;display:flex;align-items:center;gap:4px;
  padding:6px;border-radius:32px;background:var(--glass);
  backdrop-filter:blur(22px) saturate(1.5);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.16),inset 0 0 0 1px var(--edge),0 10px 32px rgba(0,0,0,.48);
}
.ph-dock::before{
  content:"";position:absolute;inset:-12px 6%;z-index:-1;border-radius:50px;
  background:linear-gradient(90deg,var(--acc),var(--warm),var(--acc)) 0/200% 100%;
  filter:blur(22px);opacity:.16;transition:opacity .5s;animation:ph-flow 5s linear infinite;
}
.ph-dock-listening::before,.ph-dock-speaking::before{opacity:.44}
.ph-dock-thinking::before{opacity:.52;animation-duration:1.4s}
@keyframes ph-flow{to{background-position:200% 0}}
.ph-dock input{
  flex:1;min-width:0;height:50px;padding:0 8px;border:0;background:none;
  color:var(--text);font:400 16px/1.3 var(--font-ui);
}
.ph-dock input:focus-visible{outline:none!important}
.ph-dock:focus-within{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--acc) 70%,#fff),0 10px 32px rgba(0,0,0,.5)}
.ph-dock input::placeholder{color:var(--muted);opacity:.9}

.ph-go{
  flex:none;display:grid;place-items:center;width:50px;height:50px;padding:0;border:0;border-radius:50%;
  color:#fff;cursor:pointer;
  background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 80%,var(--warm)),color-mix(in srgb,var(--acc) 72%,#000));
  box-shadow:inset 0 1px 1px rgba(255,255,255,.38),0 4px 14px color-mix(in srgb,var(--acc) 35%,transparent);
  transition:border-radius .32s var(--spring),transform .16s var(--spring);
}
.ph-dock-thinking .ph-go,.ph-dock-speaking .ph-go{border-radius:17px}
.ph-bars{display:flex;align-items:center;gap:3.5px;height:22px}
.ph-bars i{width:3.5px;height:100%;border-radius:2px;background:#fff;transform:scaleY(.3);animation:ph-bar .8s ease-in-out infinite alternate}
.ph-bars i:nth-child(2){animation-delay:-.5s}.ph-bars i:nth-child(3){animation-delay:-.2s}.ph-bars i:nth-child(4){animation-delay:-.7s}
@keyframes ph-bar{to{transform:scaleY(1)}}

/* Material 3 Bottom Navigation Bar */
.ph-nav{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:4px;
  padding:4px 6px 2px;
  border-radius:26px;
  background:rgba(20,7,8,.84);
  border:1px solid var(--edge);
  backdrop-filter:blur(18px);
}
.ph-nav-item{
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  min-height:54px;padding:4px 2px;border:0;border-radius:20px;background:none;
  color:var(--muted);cursor:pointer;font-family:var(--font-ui);
}
.ph-nav-pill{
  position:relative;display:grid;place-items:center;width:52px;height:28px;border-radius:999px;
  transition:background .22s var(--spring),color .22s ease;
}
.ph-nav-item.on{color:var(--text)}
.ph-nav-item.on .ph-nav-pill{
  background:color-mix(in srgb,var(--acc) 28%,rgba(255,255,255,.1));
  color:#fff;
}
.ph-nav-item small{
  font-size:11.5px;font-weight:500;line-height:1.15;max-width:100%;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.ph-nav-item.on small{font-weight:600}
.ph-nav-badge{
  position:absolute;top:-3px;inset-inline-end:4px;min-width:16px;height:16px;padding:0 4px;
  border-radius:999px;background:var(--acc);color:#fff;font:700 10px/16px var(--font-ui);
}

/* Modal Scrim & Dialog Sheets (Pilot, Updates, WhatsNew) */
.ph-scrim{
  position:fixed!important;inset:0;z-index:20;display:flex;align-items:flex-end;justify-content:center;
  background:rgba(0,0,0,.68);backdrop-filter:blur(8px);animation:jv-fade .2s ease;
}
.ph-sheet{
  display:flex;flex-direction:column;width:100%;max-width:640px;max-height:88dvh;
  border-radius:30px 30px 0 0;border:1px solid var(--edge);border-bottom:0;
  background:linear-gradient(180deg,#1d0b0c,#130607);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 -12px 44px rgba(0,0,0,.65);
  animation:ph-rise .36s var(--spring);
}
@keyframes ph-rise{from{transform:translateY(100%)}}

.ph-pilot{height:auto;gap:14px;padding:8px 22px max(env(safe-area-inset-bottom),24px);overflow-y:auto}
.ph-pilot>header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:6px 0 2px}
.ph-pilot-title{display:flex;align-items:center;gap:12px;min-width:0;flex:1}
.ph-pilot-badge{
  flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:14px;
  background:color-mix(in srgb,var(--acc) 24%,rgba(255,255,255,.06));
  border:1px solid color-mix(in srgb,var(--acc) 50%,transparent);color:#fff;
}
.ph-pilot h2{margin:0;font:600 20px/1.28 var(--font-ui);letter-spacing:-.01em;color:var(--text)}
[dir="rtl"] .ph-pilot h2{letter-spacing:0}
.ph-pilot p{margin:0;font-size:15px;line-height:1.5;color:var(--text);text-wrap:pretty}
.ph-pilot .ph-fine{font-size:13.5px;color:var(--muted)}
.ph-alert-box{padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid var(--edge)}
.ph-give{display:flex;flex-wrap:wrap;gap:10px}
.ph-give button{
  flex:1 1 135px;min-height:48px;padding:8px 14px;border:1px solid var(--edge-strong);border-radius:24px;
  background:rgba(255,255,255,.06);color:var(--text);font:500 14.5px/1.2 var(--font-ui);cursor:pointer;
}
.ph-start{
  min-height:54px;margin-top:4px;padding:0 24px;border:0;border-radius:27px;
  background:linear-gradient(145deg,color-mix(in srgb,var(--acc) 85%,var(--warm)),color-mix(in srgb,var(--acc) 78%,#100));
  color:#fff;font:600 16px/1 var(--font-ui);cursor:pointer;
  box-shadow:0 8px 24px color-mix(in srgb,var(--acc) 32%,transparent),inset 0 1px 0 rgba(255,255,255,.35);
}

/* Vision mode adjustments */
.ph-seeing .ph-aura{opacity:0}
.ph-seeing .ph-core{opacity:0;pointer-events:none;height:0;margin:0}
.ph-seeing .ph-top{background:linear-gradient(180deg,rgba(0,0,0,.55),transparent);border-radius:0 0 20px 20px}

/* Responsive Breakpoints: Compact Phones, Short Viewports / Keyboard Open, Landscape, Foldables */
@media (max-width:360px){
  .ph-top{padding-inline:12px}
  .ph-lang-btn{padding:0 10px;font-size:12px}
  .ph-ico{width:44px;height:44px}
  .ph-stat-grid,.ph-tile-grid{grid-template-columns:1fr}
  .ph-nav-pill{width:44px}
  .ph-nav-item small{font-size:10.5px}
}
@media (max-height:660px){
  .ph-core{width:clamp(108px,26dvh,190px)}
  .ph-say{padding-bottom:8px}
  .ph-l{font-size:21px}
  .ph-ideas{padding-bottom:6px}
  .ph-ideas button{height:38px;font-size:13px}
  .ph-panel-wrap{padding-bottom:calc(124px + env(safe-area-inset-bottom))}
}
@media (orientation:landscape) and (max-height:540px){
  .ph-stage{flex-direction:row;gap:18px;padding-inline:20px}
  .ph-core{width:min(38dvh,180px);margin:0;flex:none}
  .ph-stage-body{flex:1;min-width:0;align-items:flex-start}
  .ph-say{align-items:flex-start;text-align:start;padding:4px 8px 8px;margin:0}
  .ph-bottom{flex-direction:row;align-items:center;gap:10px}
  .ph-dock{flex:1}
  .ph-nav{width:auto;display:flex;padding:4px}
  .ph-nav-item{min-height:48px;padding:4px 8px}
  .ph-panel-wrap{padding-bottom:calc(74px + env(safe-area-inset-bottom))}
  .ph-panel{height:calc(100dvh - 122px)}
}
@media (prefers-reduced-motion:reduce){
  .ph *,.ph *::before,.ph *::after{animation:none!important;transition:none!important}
}
`;
