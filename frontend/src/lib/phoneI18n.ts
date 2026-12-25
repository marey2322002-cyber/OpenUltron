/**
 * Android interface localization (English LTR + Arabic RTL) and separated
 * language resolution for UI chrome vs. voice recognition vs. speech output.
 */

export type UiLang = 'en' | 'ar';
export type VoiceLang = 'en-IN' | 'en-GB' | 'en-US' | 'ar-SA' | 'ar-EG' | 'hi-IN' | 'pt-BR';
export type SpeechLang = 'auto' | VoiceLang;

export const UI_LANGS: readonly [UiLang, string, string][] = [
  ['en', 'English', 'LTR'],
  ['ar', 'العربية', 'RTL'],
];

export const isRtl = (uiLang: UiLang): boolean => uiLang === 'ar';
export const dirOf = (uiLang: UiLang): 'rtl' | 'ltr' => (uiLang === 'ar' ? 'rtl' : 'ltr');

/** Detect initial UI language from device locale when none was saved yet. */
export function defaultUiLang(): UiLang {
  if (typeof navigator !== 'undefined' && /^ar\b/i.test(navigator.language || '')) {
    return 'ar';
  }
  return 'en';
}

/** Apply document-level language and text direction for full RTL/LTR layout support. */
export function applyUiDirection(uiLang: UiLang): void {
  if (typeof document === 'undefined') return;
  const dir = dirOf(uiLang);
  document.documentElement.lang = uiLang;
  document.documentElement.dir = dir;
  document.body?.setAttribute('dir', dir);
}

/** Is this text predominantly written in Arabic script? */
export function hasArabicScript(text: string): boolean {
  const words = text.match(/[\p{L}\p{M}]+/gu) ?? [];
  if (!words.length) return false;
  const arab = words.filter((w) => /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(w)).length;
  return arab > 0 && arab >= words.length / 3;
}

/**
 * Resolve which TTS locale speaks `text` aloud.
 * Completely independent from `uiLang` (interface language):
 * - When `speechLang` is explicitly set (not `'auto'`), always use `speechLang`.
 * - When `speechLang === 'auto'`, match Arabic or Devanagari script in `text`,
 *   otherwise fall back to `recogLang` (voice recognition language).
 */
export function resolveSpeechLang(
  text: string,
  recogLang: VoiceLang,
  speechLang: SpeechLang = 'auto',
  isHindiFn?: (t: string) => boolean,
): VoiceLang {
  if (speechLang && speechLang !== 'auto') return speechLang;
  if (hasArabicScript(text)) {
    return recogLang === 'ar-EG' ? 'ar-EG' : 'ar-SA';
  }
  if (isHindiFn?.(text)) return 'hi-IN';
  return recogLang;
}

export function voiceLangLabel(lang: VoiceLang, ui: UiLang): string {
  const labels: Record<VoiceLang, [string, string]> = {
    'en-IN': ['English (India)', 'الإنجليزية (الهند)'],
    'en-GB': ['English (UK)', 'الإنجليزية (بريطانيا)'],
    'en-US': ['English (US)', 'الإنجليزية (أمريكا)'],
    'ar-SA': ['Arabic (Standard / Gulf)', 'العربية (الفصحى / الخليج)'],
    'ar-EG': ['Arabic (Egypt)', 'العربية (مصر)'],
    'hi-IN': ['Hindi', 'الهندية'],
    'pt-BR': ['Português (Brasil)', 'البرتغالية (البرازيل)'],
  };
  return labels[lang]?.[ui === 'ar' ? 1 : 0] ?? lang;
}

export function speechLangLabel(lang: SpeechLang, ui: UiLang): string {
  if (lang === 'auto') {
    return ui === 'ar' ? 'تلقائي (يطابق لغة الرد)' : 'Auto (match reply language)';
  }
  return voiceLangLabel(lang, ui);
}

export function accentLabel(accent: string, fallback: string, ui: UiLang): string {
  if (ui !== 'ar') return fallback;
  const ar: Record<string, string> = {
    ultron: 'أحمر ألترون',
    neon: 'أزرق نيون',
    arc: 'سماوي متوهج',
    crimson: 'قرمزي',
    gold: 'ذهبي',
    emerald: 'زمردي',
    violet: 'بنفسجي',
  };
  return ar[accent] ?? fallback;
}

export function greetingText(name: string, ui: UiLang, hour = new Date().getHours()): string {
  if (ui === 'ar') {
    const period = hour < 12 ? 'صباح الخير' : 'مساء الخير';
    return name ? `${period}، ${name}` : period;
  }
  return `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}${name ? `, ${name}` : ''}`;
}

export type PhoneStrings = typeof EN;

const EN = {
  brand: 'ULTRON',
  linkedPc: 'Linked to your PC',
  standalone: 'Standalone',
  onDeviceAi: 'On-device AI',
  switchLangLabel: 'Switch interface language to Arabic',
  switchLangShort: 'عربي',

  // Navigation
  navCore: 'Core',
  navChat: 'Chat',
  navDashboard: 'Dashboard',
  navSettings: 'Settings',
  navLabel: 'Primary navigation',

  // Top / Core controls
  showHumanoid: 'Show the humanoid',
  showOrb: 'Show the orb',
  lookOrbShort: 'Orb',
  lookHumanoidShort: 'Humanoid',
  chatAndActivity: 'Chat and activity',
  settingsReadyUpdate: 'Settings, an update is ready',
  settingsLabel: 'Settings',
  startTalking: 'Start talking',
  stopListening: 'Stop listening',
  interrupt: 'Interrupt',

  // Phase states
  stateIdle: 'Tap the core to talk',
  stateListening: 'Listening',
  stateThinkingLocal: 'Thinking on this phone. The first answer takes the longest.',
  stateThinking: 'Thinking',
  stateSpeaking: 'Speaking',
  wakingHumanoid: 'The humanoid is loading. It needs the internet for that.',

  // Quick ideas
  askCameraIdea: 'Ask about what you see',
  pilotIdea: 'Pilot: I use your phone for you',
  ideas: [
    ['Plan my day', 'Plan my day'],
    ['What’s in the news today?', 'What’s in the news today?'],
    ['Explain something new to me', 'Explain something new to me'],
  ] as readonly [string, string][],

  // Dock
  closeCamera: 'Close the camera',
  openCamera: 'Open the camera',
  pilotOff: 'Switch Pilot off',
  pilotOn: 'Switch Pilot on',
  messageUltron: 'Message Ultron',
  placeholderPilot: 'What should I do?',
  placeholderVision: 'Ask about this',
  placeholderAsk: 'Ask Ultron',
  send: 'Send',
  stop: 'Stop',
  talk: 'Talk',
  close: 'Close',
  back: 'Back',

  // Chat view
  tabChat: 'Chat',
  tabActivity: 'Activity',
  tabPc: 'My PC',
  tabOverview: 'Overview',
  chatTitle: 'Conversation',
  newChat: 'New chat',
  emptyChat: 'Your chats with Ultron show up here.',
  emptyChatSub: 'Tap a suggestion below, type a message, or tap the mic to start talking.',
  roleUser: 'You',
  roleUltron: 'Ultron',
  roleSystem: 'System',

  // Dashboard view
  dashboardTitle: 'Dashboard',
  statusCardTitle: 'System Status',
  statusConnection: 'Connection',
  statusBrain: 'Active AI',
  statusPilot: 'Pilot Automation',
  statusLook: 'Visual Core',
  pilotActive: 'Active',
  pilotStandby: 'Standby',
  quickControlsTitle: 'Quick Controls',
  visionAction: 'Vision Camera',
  visionActiveSub: 'Camera open',
  visionIdleSub: 'Ask about surroundings',
  pilotAction: 'Ultron Pilot',
  pilotActiveSub: 'Driving apps',
  pilotIdleSub: 'Automate tasks',
  lookAction: 'Core Appearance',
  pcSyncAction: 'PC Link & AI',
  pcVitalsTitle: 'PC Vitals',
  activityTitle: 'Recent Activity',
  meterCpu: 'Processor',
  meterRam: 'Memory',
  meterGpu: 'Graphics',
  pcBrainLabel: 'Brain',
  pcCloud: 'Cloud',
  pcUptimeLabel: 'Running for',
  emptyActivityLinked: 'Nothing yet. Ask me to do something on your PC.',
  emptyActivityUnlinked: 'Link your PC in Settings to see what Ultron does there.',
  emptyPcUnlinked: 'Link your PC in Settings to see how it’s doing.',
  openPcSettings: 'Configure PC Link',

  // Pilot card dialog
  pilotHeadline: 'Pilot is a premium feature. You get it free.',
  pilotSupportBody: 'One person builds this. If it helps you, please give something back: a star costs nothing, a chai is ₹50, a coffee ₹200.',
  giveStar: '⭐ Give a star',
  giveCoffee: '☕ Chai or coffee',
  pilotOldAndroid: 'Pilot needs Android 11 or newer.',
  pilotAllowPrefix: 'First, allow it once: in Android’s Accessibility settings, open ',
  pilotAllowName: 'Ultron Pilot',
  pilotAllowSuffix: ' and switch it on. Then tap Pilot here again.',
  pilotRestrictedHint: 'Is it greyed out? Open Ultron’s App info in Android settings, tap the three dots, then “Allow restricted settings”.',
  openAndroidSettings: 'Open Android settings',
  pilotSafetyFine: 'Pilot sends the words on your screen to the AI you chose. It asks before it sends, buys or deletes, never types passwords, and stays out of banking apps. Stop it with STOP.',
  startPilot: 'Start Pilot',

  // Settings titles & menu
  settingsTitles: {
    menu: 'Settings',
    ai: 'AI and keys',
    gemma: 'Gemma on this phone',
    other: 'Another AI',
    pc: 'Your PC',
    voice: 'Voice and language',
    talk: 'Conversation',
    look: 'Look and theme',
    support: 'Support Ultron',
    about: 'About and help',
    help: 'What you can say',
    notes: 'What’s new',
  },
  closeSettings: 'Close settings',
  uiLanguageTitle: 'Interface language',
  uiLanguageHint: 'Changes menus and layout direction (RTL/LTR) only. Voice recognition and speech stay separate.',
  addFreeKey: 'Add a free key',
  gemmaOnPhoneNow: 'Gemma on this phone',
  pcNotUsed: 'Not used',
  pcLinkedNow: 'Linked',
  pcNotAnswering: 'Not answering',
  pcNotLinkedYet: 'Not linked yet',
  maleVoice: 'Male',
  femaleVoice: 'Female',
  phoneVoice: 'Phone voice',
  shortReplies: 'Short',
  detailedReplies: 'Detailed',
  repliesNow: (style: string, callMe: string) =>
    `${style} replies${callMe ? `, calls you ${callMe}` : ''}`,
  supportThanks: (who: string) => `Thank you, ${who}`,
  supportSub: 'Ultron is free. Help keep it going',
  versionReady: (v: string) => `Version ${v} is ready for you`,
  versionNow: (v: string) => `Version ${v}`,
  gemmaReadySub: 'Ready, works without internet',
  gemmaDownloadSub: 'Private and free, no key. 2.5 GB',
  otherKeyAdded: 'Key added',
  otherKeySub: 'Any service with an OpenAI-style address',
  pcAnswersWith: 'Your PC answers with',
  pcCloudFirst: 'Cloud first (fast, free)',
  pcLocalOnly: 'Its own AI only (private, slower)',

  // Voice & Speech settings (separated!)
  voiceRecogLabel: 'Language you speak',
  voiceRecogHint: 'Used by microphone speech recognition when you talk.',
  speechOutputLabel: 'Speech output language',
  speechOutputHint: 'Used when Ultron speaks replies aloud. Independent from interface language.',
  voiceEngineLabel: 'Voice engine',
  engineUltron: 'Ultron (deep, metallic)',
  engineBrowser: 'Phone voice (instant)',
  engineKokoro: 'Kokoro (your PC, about 3 s per sentence)',
  voiceLabel: 'Voice',
  autoBritishVoice: 'Auto (best British voice)',
  speakingSpeed: 'Speaking speed',
  wakeWordTitle: 'Say “Ultron” to start',
  wakeWordSub: 'Follow-ups within 30 seconds don’t need it',

  // Conversation settings
  repliesPick: 'Replies',
  callsYouLabel: 'Ultron calls you',
  callsYouPlaceholder: 'sir',
  creatorLabel: 'Who made it, when someone asks',
  creatorPlaceholder: 'Your name',
  staysOnPhone: 'Stays on this phone.',
  adhdTitle: 'ADHD mode',
  adhdSub: 'Short answers, the next step first, one step at a time. Kept on your PC',

  // Look & Theme
  defaultLookLegend: 'Your default look',
  looks: {
    neural: ['Neural orb', 'The red orb that reacts to everything. Ultron’s own'],
    classic: ['Web orb', 'A glowing web. Lighter, for older phones'],
    humanoid: ['Humanoid', 'The hologram, full screen'],
  } as Record<'neural' | 'classic' | 'humanoid', [string, string]>,
  lookHint: 'Ultron opens with this one. Say “humanoid mode” or “orb mode”, or tap the figure at the top, to change it for now.',
  colourLegend: 'Colour',

  // About, Help, Notes, Reset, Support
  whatsNewRow: 'What’s new',
  whatsNewSub: 'What changed in each version',
  whatCanSayRow: 'What you can say',
  whatCanSaySub: 'Examples for everything Ultron does',
  linkProblem: ['Report a problem', 'Opens GitHub. Never post your AI keys'] as [string, string],
  linkPrivacy: ['Privacy', 'What leaves your phone, and where it goes'] as [string, string],
  linkSource: ['Source code', 'Open source, by Nitish and contributors'] as [string, string],
  linkCredits: ['Credits', 'The projects Pilot builds on'] as [string, string],
  linkReleases: ['All versions', 'On GitHub'] as [string, string],
  youHaveThisOne: 'You have this one',
  versionHeading: (v: string) => `Version ${v}`,
  whatsNewIn: (v: string) => `What’s new in ${v}`,
  gotIt: 'Got it',
  changesGroup: 'Changes',
  resetButton: 'Reset settings',
  resetDone: 'Done. Everything is back to how it came.',
  resetAskLabel: 'Reset settings?',
  resetAskBody: 'Voice, language, conversation, look and colour go back to how they came. Your AI keys, PC link and memory stay.',
  resetConfirm: 'Yes, reset',
  cancel: 'Cancel',
  supportHint: 'Ultron is free and open source. A small tip pays for the time that goes into it.',
  supportCta: 'Support Ultron',
  supporterActive: (who: string, exp: string) =>
    `Thank you, ${who}. New features reach you first${exp < '2090' ? `, until ${exp}` : ''}.`,
  supporterKeyLabel: 'Supporter key',
  addKeyBtn: 'Add key',
  badSupporterKey: 'That key is not valid, or it has run out.',
  supporterNote: 'Supporters get new features about six weeks before everyone else. Everything else stays free.',
  helpItems: [
    ['Talk to it', 'Tap the orb and speak, or type below.', 'What’s the weather in Pune?'],
    ['Quick commands', 'Alarms, timers, music, volume, calls and opening apps work at once, without an AI key.', 'Set a timer for 10 minutes'],
    ['Show it something', 'Tap the camera, point it at a menu, a plant or a page, and ask.', 'Translate this'],
    ['Let it use your apps', 'Tap the crosshair and say the task. Pilot asks before it posts, sends, buys or deletes, and STOP ends it.', 'Open the calculator and work out 5 plus 4'],
    ['Memory', 'It keeps what you tell it on this phone.', 'Remember that I park on level 3'],
    ['Change the look', 'Tap the figure at the top, or say it.', 'Humanoid mode'],
    ['With your PC', 'When it’s linked, your PC gets the commands. Add “on my phone” to do them here.', 'Set an alarm for 7 on my phone'],
  ] as [string, string, string?][],

  // Setup & AI keys
  setupDialogLabel: 'Set up Ultron',
  closeSetup: 'Close setup',
  setupTitle: 'How should I think?',
  setupSubtitle: 'Pick one. Each has a free way, and you can add the others later.',
  setupLinkPc: 'Link my PC',
  setupLinkPcSub: 'Already use Ultron there? Scan its code. Your AI keys and OmniRoute come along.',
  setupAiKey: 'AI key',
  setupAiKeyReady: (names: string) => `Ready: ${names}`,
  setupAiKeySub: 'Free from OpenRouter, NVIDIA or Google. Or your own Claude or OpenAI.',
  setupOnPhone: 'On this phone',
  setupOnPhoneReady: 'Ready: Google Gemma',
  setupOnPhoneSub: 'Google Gemma. No key, private, works offline. 2.5 GB.',
  done: 'Done',
  later: 'Later',
  yourAiKeys: 'Your AI keys',
  keyStepIntro: 'Free ones take turns when one is busy. A paid one is used only while you switch it on, and it then answers first.',
  freeLabel: 'Free',
  paidLabel: 'Paid',
  addAKey: 'Add a key',
  keyAdded: 'Key added',
  keyFromPc: 'Key from your PC',
  keyOnPc: 'Key on your PC',
  stateOn: 'on',
  stateOff: 'off',
  useProvider: (name: string) => `Use ${name}`,
  costWarnTitle: 'This will cost you money.',
  costWarnBody: (name: string) => `${name} is a paid API: every answer is charged to your account there. Make sure you have enough credits.`,
  copyingFromPc: 'Copying key from PC…',
  yesUseProvider: (name: string) => `Yes, use ${name}`,
  keepOff: 'Keep it off',
  openAndSignIn: (name: string) => `Open ${name} and sign in.`,
  openProvider: (name: string) => `Open ${name}`,
  tapMakeKeyPrefix: 'Tap ',
  tapMakeKeySuffix: ', give it any name, then copy the key.',
  comeBackPaste: 'Come back here and paste it.',
  pasteMyKey: 'Paste my key',
  typeKeyHere: 'Or type it here',
  aiKeyAria: 'AI key',
  addBtn: 'Add',
  keyStaysLocal: 'The key stays on this phone and goes only to that service.',
  removeThisKey: 'Remove this key',
  badKeyFormat: 'That isn’t an AI key. Keys start like this: OpenRouter sk-or-, NVIDIA nvapi-, Google AQ. or AIza, Claude sk-ant-api, OpenAI sk-proj-.',
  checkingKey: 'Checking…',
  linkPcFirstForKey: 'Link your PC first to copy its key, or add one below.',
  connectPcFirstForKey: (name: string) => `Connect to your PC first to copy its ${name} key, or add one below.`,
  signInNotes: {
    openrouter: 'It’s free, no card needed.',
    nvidia: 'It’s free; it may ask for your phone number.',
    google: 'It’s free, no card needed, and good with photos. On the free plan Google may use what you send to improve its products. If you turned on billing there, it costs you.',
    claude: 'You pay Anthropic for what you use.',
    openai: 'You pay OpenAI for what you use.',
  },
  gemmaIntro: 'Google’s Gemma 4 E2B runs on this phone: nothing leaves it, no account, works on a plane. Needs 2.5 GB of storage, and Wi-Fi for the one-time download.',
  gemmaLowMem: 'This phone has little memory, so Gemma may stop or run slowly. A free cloud key works better here.',
  gemmaChecking: 'Checking the download…',
  gemmaDownloading: (pct: number) => `Downloading… ${pct}%`,
  gemmaWaitingWifi: 'Waiting for internet. The download continues by itself.',
  cancelDownload: 'Cancel download',
  gemmaReadyStatus: 'Ready on this phone.',
  gemmaFirstCheck: 'Answer with Gemma first, before cloud keys (slower, private)',
  deleteModelBtn: 'Delete the 2.5 GB model',
  gemmaFailed: 'The download didn’t finish. Check storage and internet, then try again.',
  downloadGemmaBtn: 'Download (2.5 GB, on Wi-Fi)',

  // PhoneLink & Scanner & OtherAi
  howUltronRuns: 'How Ultron runs',
  modeStandalone: 'Standalone',
  modeLinkedPc: 'Linked to my PC',
  runsAloneHint: 'Ultron runs on this phone alone.',
  linkedStatus: (host: string) => `Linked to ${host}. Same brain, tools and chat as your PC.`,
  pcNotAnsweringHint: 'Your PC isn’t answering, so Ultron runs on this phone until it does.',
  scanInstructionsHint: 'On your PC, open Ultron, then Settings, Phone, Pair my phone. Scan the code it shows.',
  scanNewCode: 'Scan a new code',
  scanQrCode: 'Scan the QR code',
  typeItInstead: 'Type it in instead',
  pcAddressLabel: 'PC address (Tailscale)',
  pairingKeyLabel: 'Pairing key (from the PC)',
  saveAndConnect: 'Save and connect',
  forgetPcBtn: 'Forget this PC and its AI keys',
  withoutPcClouds: (names: string, copied: boolean) =>
    `Without the PC: ${names}${copied ? ' (keys copied from your PC)' : ''}.`,
  withoutPcNeedKey: 'Without the PC, Ultron needs a free AI key or Gemma on this phone.',
  badTailnetError: 'Use the https://…ts.net address shown on your PC.',
  emptyPairKeyError: 'Enter the pairing key shown on your PC.',
  otherAiIntro: 'For any AI service with an OpenAI-style address. Your key stays on this phone and goes only to that address.',
  apiKeyLabel: 'API key',
  modelLabel: 'Model',
  apiAddressLabel: 'API address',
  saveBtn: 'Save',
  savedPrefix: 'Saved. ',
  otherAiCostHint: 'It may cost you, so it stays off until you switch it on under AI and keys.',
  scanDialogLabel: 'Scan the code on your PC',
  closeScanner: 'Close the scanner',
  scanHeader: 'Scan your PC’s code',
  linkConfirmAria: 'Link this phone?',
  linkConfirmTitle: 'Link to this PC?',
  linkConfirmBody: 'Ultron will use this PC’s brain and tools, share its chat, and copy its AI keys to this phone. Say yes only if it’s yours.',
  yesLinkIt: 'Yes, link it',
  noBtn: 'No',
  notUltronQr: 'That isn’t an Ultron code. On your PC: Settings, Phone, Pair my phone.',
  cameraPermDenied: 'Ultron needs the camera. Allow it in Android Settings, Apps, Ultron, Permissions.',
  scannerFailed: 'The scanner didn’t start. Choose “Type it in instead”.',

  // Vision camera
  cameraRegion: 'Camera',
  whichCamera: 'Which camera',
  camBack: 'Back',
  camFront: 'Front',
  camBoth: 'Both',
  bothCamsFailed: 'This phone can’t run both cameras at once, so I’m using the back one.',
  noSuchCam: (side: 'front' | 'back') => `This phone has no ${side} camera.`,
  camStartFailed: 'The camera didn’t start. Close other camera apps and try again.',
  visionAsks: [
    ['What is this?', 'What is this?'],
    ['Translate', 'Translate the text you see into my language, and say which language it was.'],
    ['Calories', 'Estimate the calories in this food, item by item, with a total.'],
    ['Fix my plant', 'Look at this plant. Which pest, disease or problem do you see, and how do I fix it?'],
  ] as [string, string][],

  // Updates
  closeDownloadContinues: 'Close, the download goes on',
  downloadProgressLabel: 'Download',
  updateHereTitle: (v: string) => `Ultron ${v} is here`,
  updateSizeFine: (mine: string, mb: number) => `You have ${mine}. The download is ${mb} MB.`,
  updateReadyFine: 'Downloaded. Android asks you to confirm.',
  updateKeepFine: 'Your settings, keys and memory stay. The first time, Android asks you to allow installs from Ultron.',
  downloadingBtn: 'Downloading',
  installBtn: 'Install',
  tryAgainBtn: 'Try again',
  installNowBtn: 'Install now',
  hideBtn: 'Hide',
  checkingUpdates: 'Checking…',
  downloadingPct: (v: string, pct: number) => `Downloading ${v}, ${pct}%`,
  readyForYou: (v: string) => `${v} is ready for you`,
  haveNewest: 'You have the newest version',
  autoUpdatesSub: 'Ultron looks for updates by itself',
  updateBtn: 'Update',
  checkUpdatesBtn: 'Check for updates',
  githubUnreachable: 'Couldn’t reach GitHub. Check your internet and try again.',

  // System UI notes & Support dialog
  needBrainNote: 'I need a brain first: link your PC, add a free AI key, or use Gemma on this phone.',
  micPrefix: 'Microphone',
  photoGoogleHint: 'A free Google key helps with photos: Settings, AI and keys.',
  cameraBlindAr: 'الكاميرا لا تعرض شيئاً. اسمح بإذن الكاميرا لتطبيق Ultron من إعدادات أندرويد، أو أغلقها وافتحها مجدداً.',
  supportDialogAria: 'Support Ultron',
  supportWrappedKicker: 'ULTRON // YOUR MONTH, WRAPPED',
  supportHelloKicker: 'ULTRON // HELLO, HUMAN',
  supportStatDone: 'things I did for you',
  supportStatDays: (days: number) => `${days === 1 ? 'day' : 'days'} we worked together`,
  supportStatZero: 'ads, trackers or paywalls',
  supportPunchUsed: "If I've been useful, is that worth one ",
  supportPunchNew: 'Free, private, no ads. If you like me, buy my human a ',
  supportStarTitle: '⭐ Star on GitHub',
  supportStarBody: 'Costs nothing. Helps others find me.',
  supportGiveStarBtn: 'Give a star',
  supportFromIndia: 'From India · UPI',
  supportChaiTitle: 'A chai or coffee ☕',
  supportScanUpi: 'Scan with any UPI app',
  supportOutsideIndia: 'Outside India · crypto',
  supportCopyAddress: 'Copy address',
  supportFootPrefix: 'Supporters join the ',
  supportHallOfFame: 'Hall of fame ♥',
  supportFootSuffix: '. Built by one human, mostly at 3 AM; Ultron stays free either way. ',
  supportMaybeLater: 'Maybe later',
};

const AR: PhoneStrings = {
  brand: 'ألترون',
  linkedPc: 'متصل بالحاسوب',
  standalone: 'وضع مستقل',
  onDeviceAi: 'ذكاء محلي على الهاتف',
  switchLangLabel: 'تغيير لغة الواجهة إلى الإنجليزية',
  switchLangShort: 'EN',

  // Navigation
  navCore: 'الرئيسية',
  navChat: 'المحادثة',
  navDashboard: 'لوحة التحكم',
  navSettings: 'الإعدادات',
  navLabel: 'التنقل الرئيسي',

  // Top / Core controls
  showHumanoid: 'إظهار النموذج البشري',
  showOrb: 'إظهار النواة الضوئية',
  lookOrbShort: 'النواة',
  lookHumanoidShort: 'الهولوغرام',
  chatAndActivity: 'المحادثة والنشاط',
  settingsReadyUpdate: 'الإعدادات، يوجد تحديث جاهز',
  settingsLabel: 'الإعدادات',
  startTalking: 'ابدأ التحدث',
  stopListening: 'إيقاف الاستماع',
  interrupt: 'مقاطعة',

  // Phase states
  stateIdle: 'اضغط على النواة للتحدث',
  stateListening: 'جارٍ الاستماع',
  stateThinkingLocal: 'يفكر على هذا الهاتف. الإجابة الأولى تستغرق وقتاً أطول.',
  stateThinking: 'جارٍ التفكير',
  stateSpeaking: 'يتحدث الآن',
  wakingHumanoid: 'جارٍ تحميل النموذج الهولوغرامي. يتطلب اتصالاً بالإنترنت.',

  // Quick ideas
  askCameraIdea: 'اسأل عما تراه بالكاميرا',
  pilotIdea: 'الطيار الآلي: أتحكم بهاتفك نيابةً عنك',
  ideas: [
    ['خطط ليومي', 'خطط ليومي'],
    ['ما أبرز أخبار اليوم؟', 'ما أبرز أخبار اليوم؟'],
    ['اشرح لي شيئاً جديداً', 'اشرح لي شيئاً جديداً'],
  ],

  // Dock
  closeCamera: 'إغلاق الكاميرا',
  openCamera: 'فتح الكاميرا',
  pilotOff: 'إيقاف الطيار الآلي',
  pilotOn: 'تشغيل الطيار الآلي',
  messageUltron: 'مراسلة ألترون',
  placeholderPilot: 'ماذا تريدني أن أفعل؟',
  placeholderVision: 'اسأل عن هذا المشهد',
  placeholderAsk: 'اسأل ألترون...',
  send: 'إرسال',
  stop: 'إيقاف',
  talk: 'تحدث',
  close: 'إغلاق',
  back: 'رجوع',

  // Chat view
  tabChat: 'المحادثة',
  tabActivity: 'النشاط',
  tabPc: 'حاسوبي',
  tabOverview: 'نظرة عامة',
  chatTitle: 'المحادثة',
  newChat: 'محادثة جديدة',
  emptyChat: 'ستظهر محادثاتك مع ألترون هنا.',
  emptyChatSub: 'اختر اقتراحاً بالأسفل، أو اكتب رسالتك، أو اضغط على الميكروفون للتحدث.',
  roleUser: 'أنت',
  roleUltron: 'ألترون',
  roleSystem: 'النظام',

  // Dashboard view
  dashboardTitle: 'لوحة التحكم',
  statusCardTitle: 'حالة النظام',
  statusConnection: 'الاتصال',
  statusBrain: 'المحرك النشط',
  statusPilot: 'الطيار الآلي (Pilot)',
  statusLook: 'المظهر المرئي',
  pilotActive: 'نشط',
  pilotStandby: 'في الانتظار',
  quickControlsTitle: 'تحكم سريع',
  visionAction: 'كاميرا الرؤية',
  visionActiveSub: 'الكاميرا مفتوحة',
  visionIdleSub: 'اسأل عما حولك',
  pilotAction: 'طيار ألترون',
  pilotActiveSub: 'يتحكم بالتطبيقات',
  pilotIdleSub: 'أتمتة المهام',
  lookAction: 'مظهر النواة',
  pcSyncAction: 'ربط الحاسوب والذكاء',
  pcVitalsTitle: 'مؤشرات الحاسوب',
  activityTitle: 'النشاط الأخير',
  meterCpu: 'المعالج',
  meterRam: 'الذاكرة',
  meterGpu: 'معالج الرسوميات',
  pcBrainLabel: 'العقل المدبر',
  pcCloud: 'سحابي',
  pcUptimeLabel: 'يعمل منذ',
  emptyActivityLinked: 'لا يوجد نشاط بعد. اطلب مني تنفيذ مهمة على حاسوبك.',
  emptyActivityUnlinked: 'اربط حاسوبك من الإعدادات لعرض ما ينفذه ألترون هناك.',
  emptyPcUnlinked: 'اربط حاسوبك من الإعدادات لمتابعة حالته ومؤشراته.',
  openPcSettings: 'إعداد ربط الحاسوب',

  // Pilot card dialog
  pilotHeadline: 'ميزة الطيار الآلي متقدمة، وهي مجانية لك بالكامل.',
  pilotSupportBody: 'يطور هذا المشروع شخص واحد. إذا أفادك، يمكنك دعمه بنجمة مجانية على GitHub أو كوب قهوة.',
  giveStar: '⭐ امنح نجمة',
  giveCoffee: '☕ ادعم المطور',
  pilotOldAndroid: 'يتطلب الطيار الآلي نظام أندرويد 11 أو أحدث.',
  pilotAllowPrefix: 'أولاً، فعّله مرة واحدة: من إعدادات إمكانية الوصول في أندرويد، افتح ',
  pilotAllowName: 'Ultron Pilot',
  pilotAllowSuffix: ' وقم بتشغيله، ثم اضغط على زر الطيار هنا مجدداً.',
  pilotRestrictedHint: 'هل يظهر غير مفعل؟ افتح معلومات تطبيق Ultron في إعدادات أندرويد، اضغط النقاط الثلاث، ثم اختر «السماح بالإعدادات المقيدة».',
  openAndroidSettings: 'فتح إعدادات أندرويد',
  pilotSafetyFine: 'يرسل الطيار الآلي النصوص الظاهرة على الشاشة إلى الذكاء الاصطناعي الذي اخترته. يستأذنك قبل الإرسال أو الشراء أو الحذف، ولا يكتب كلمات المرور أبداً، ويتجنب تطبيقات البنوك. أوقفه بزر STOP.',
  startPilot: 'بدء الطيار الآلي',

  // Settings titles & menu
  settingsTitles: {
    menu: 'الإعدادات',
    ai: 'الذكاء الاصطناعي والمفاتيح',
    gemma: 'نموذج Gemma على الهاتف',
    other: 'مزود ذكاء آخر',
    pc: 'حاسوبك الشخصي',
    voice: 'الصوت واللغات',
    talk: 'أسلوب المحادثة',
    look: 'المظهر والألوان',
    support: 'دعم ألترون',
    about: 'حول التطبيق والمساعدة',
    help: 'ماذا يمكنك أن تقول',
    notes: 'الجديد في التحديثات',
  },
  closeSettings: 'إغلاق الإعدادات',
  uiLanguageTitle: 'لغة الواجهة',
  uiLanguageHint: 'تغيّر لغة القوائم واتجاه الواجهة (من اليمين لليسار أو العكس) فقط، بشكل مستقل عن لغة التعرف الصوتي والنطق.',
  addFreeKey: 'أضف مفتاحاً مجانياً',
  gemmaOnPhoneNow: 'Gemma على هذا الهاتف',
  pcNotUsed: 'غير مستخدم',
  pcLinkedNow: 'متصل الآن',
  pcNotAnswering: 'لا يستجيب حالياً',
  pcNotLinkedYet: 'غير مرتبط بعد',
  maleVoice: 'صوت رجالي',
  femaleVoice: 'صوت نسائي',
  phoneVoice: 'صوت الهاتف',
  shortReplies: 'مختصرة',
  detailedReplies: 'مفصّلة',
  repliesNow: (style: string, callMe: string) =>
    `ردود ${style}${callMe ? `، يناديك «${callMe}»` : ''}`,
  supportThanks: (who: string) => `شكراً لك، ${who}`,
  supportSub: 'ألترون مجاني ومفتوح المصدر. ساهم في استمراره',
  versionReady: (v: string) => `الإصدار ${v} جاهز للتثبيت`,
  versionNow: (v: string) => `الإصدار ${v}`,
  gemmaReadySub: 'جاهز، يعمل بدون إنترنت',
  gemmaDownloadSub: 'خاص ومجاني بدون مفتاح · 2.5 غيغابايت',
  otherKeyAdded: 'تمت إضافة المفتاح',
  otherKeySub: 'أي خدمة متوافقة مع واجهة OpenAI',
  pcAnswersWith: 'يجيب حاسوبك باستخدام',
  pcCloudFirst: 'السحابة أولاً (سريع ومجاني)',
  pcLocalOnly: 'الذكاء المحلي فقط (خصوصية أعلى، أبطأ)',

  // Voice & Speech settings (separated!)
  voiceRecogLabel: 'لغة التحدث والتعرف الصوتي (الميكروفون)',
  voiceRecogHint: 'اللغة التي يستمع بها الميكروفون لكلامك.',
  speechOutputLabel: 'لغة النطق الصوتي (صوت ألترون)',
  speechOutputHint: 'اللغة التي ينطق بها ألترون الردود المسموعة، منفصلة تماماً عن لغة الواجهة.',
  voiceEngineLabel: 'محرك الصوت',
  engineUltron: 'ألترون (عميق ومعدني)',
  engineBrowser: 'صوت الهاتف (فوري)',
  engineKokoro: 'Kokoro (عبر الحاسوب، حوالي 3 ثوانٍ للجملة)',
  voiceLabel: 'الصوت',
  autoBritishVoice: 'تلقائي (أفضل صوت متاح)',
  speakingSpeed: 'سرعة النطق',
  wakeWordTitle: 'قل «Ultron» للبدء',
  wakeWordSub: 'المتابعة خلال 30 ثانية لا تحتاج إلى كلمة التنبيه',

  // Conversation settings
  repliesPick: 'طول الردود',
  callsYouLabel: 'يناديك ألترون بـ',
  callsYouPlaceholder: 'سيدي',
  creatorLabel: 'اسم الصانع عند السؤال عنه',
  creatorPlaceholder: 'اسمك',
  staysOnPhone: 'يبقى محفوظاً على هذا الهاتف فقط.',
  adhdTitle: 'وضع التركيز المبسّط (ADHD)',
  adhdSub: 'إجابات قصيرة والخطوة التالية أولاً، خطوة بخطوة. محفوظ على حاسوبك',

  // Look & Theme
  defaultLookLegend: 'المظهر الافتراضي',
  looks: {
    neural: ['النواة العصبية', 'النواة الحمراء التفاعلية الخاصة بألترون'],
    classic: ['نواة الشبكة', 'شبكة مضيئة أخف للهواتف الأقدم'],
    humanoid: ['النموذج البشري', 'الهولوغرام بملء الشاشة'],
  },
  lookHint: 'يفتح ألترون بهذا المظهر افتراضياً. يمكنك التبديل مؤقتاً من الزر العلوي أو بقول «humanoid mode» أو «orb mode».',
  colourLegend: 'اللون المميز',

  // About, Help, Notes, Reset, Support
  whatsNewRow: 'ما الجديد',
  whatsNewSub: 'التغييرات في كل إصدار',
  whatCanSayRow: 'أمثلة الأوامر الصوتية',
  whatCanSaySub: 'أمثلة لكل ما يستطيع ألترون القيام به',
  linkProblem: ['الإبلاغ عن مشكلة', 'يفتح GitHub — لا تنشر مفاتيح الذكاء الخاصة بك أبداً'],
  linkPrivacy: ['الخصوصية', 'ما الذي يغادر هاتفك وإلى أين يذهب'],
  linkSource: ['الكود المصدري', 'مفتوح المصدر بواسطة Nitish والمساهمين'],
  linkCredits: ['شكر وتقدير', 'المشاريع المفتوحة التي يعتمد عليها الطيار الآلي'],
  linkReleases: ['جميع الإصدارات', 'على GitHub'],
  youHaveThisOne: 'مثبّت لديك حالياً',
  versionHeading: (v: string) => `الإصدار ${v}`,
  whatsNewIn: (v: string) => `ما الجديد في الإصدار ${v}`,
  gotIt: 'حسناً',
  changesGroup: 'التغييرات',
  resetButton: 'إعادة ضبط الإعدادات',
  resetDone: 'تمت إعادة الضبط إلى الإعدادات الافتراضية.',
  resetAskLabel: 'إعادة ضبط الإعدادات؟',
  resetAskBody: 'ستعود إعدادات الصوت واللغة والمحادثة والمظهر واللون إلى الوضع الافتراضي، مع الاحتفاظ بمفاتيح الذكاء وربط الحاسوب والذاكرة.',
  resetConfirm: 'نعم، أعد الضبط',
  cancel: 'إلغاء',
  supportHint: 'ألترون مجاني ومفتوح المصدر. مساهمتك البسيطة تدعم وقت تطويره.',
  supportCta: 'دعم ألترون',
  supporterActive: (who: string, exp: string) =>
    `شكراً لك يا ${who}. تصلك الميزات الجديدة أولاً${exp < '2090' ? ` حتى ${exp}` : ''}.`,
  supporterKeyLabel: 'مفتاح الداعم',
  addKeyBtn: 'إضافة المفتاح',
  badSupporterKey: 'هذا المفتاح غير صالح أو انتهت صلاحيته.',
  supporterNote: 'يحصل الداعمون على الميزات الجديدة قبل الجميع بنحو ستة أسابيع، ويبقى كل شيء آخر مجانياً.',
  helpItems: [
    ['تحدث إليه مباشرة', 'اضغط على النواة وتحدث، أو اكتب رسالتك بالأسفل.', 'ما حالة الطقس اليوم؟'],
    ['أوامر الهاتف الفورية', 'المنبهات والمؤقتات والموسيقى ومستوى الصوت والمكالمات وفتح التطبيقات تعمل فوراً بدون مفتاح ذكاء.', 'Set a timer for 10 minutes'],
    ['أرِهِ ما أمامك', 'اضغط زر الكاميرا، وجّهها نحو قائمة طعام أو نبات أو صفحة واسأله.', 'ترجم هذا النص'],
    ['دعه يستخدم تطبيقاتك', 'اضغط زر التصويب وحدد المهمة. يستأذنك الطيار الآلي قبل الإرسال أو الشراء أو الحذف، وزر STOP يوقفه فوراً.', 'Open the calculator and work out 5 plus 4'],
    ['الذاكرة الشخصية', 'يحفظ ما تخبره به على هذا الهاتف.', 'Remember that I park on level 3'],
    ['تغيير المظهر', 'اضغط أيقونة المجسم في الأعلى أو اطلب ذلك صوتياً.', 'Humanoid mode'],
    ['مع حاسوبك المرتبط', 'عند الربط، ينفذ الحاسوب الأوامر افتراضياً. أضف «on my phone» لتنفيذها على الهاتف.', 'Set an alarm for 7 on my phone'],
  ],

  // Setup & AI keys
  setupDialogLabel: 'إعداد ألترون',
  closeSetup: 'إغلاق الإعداد',
  setupTitle: 'كيف تريدني أن أفكر؟',
  setupSubtitle: 'اختر طريقة واحدة للبدء. تتوفر خيارات مجانية، ويمكنك إضافة البقية لاحقاً.',
  setupLinkPc: 'ربط حاسوبي الشخصي',
  setupLinkPcSub: 'هل تستخدم ألترون على حاسوبك؟ امسح رمز QR لنقل مفاتيح الذكاء وOmniRoute تلقائياً.',
  setupAiKey: 'مفتاح ذكاء اصطناعي',
  setupAiKeyReady: (names: string) => `جاهز: ${names}`,
  setupAiKeySub: 'مجاناً من OpenRouter أو NVIDIA أو Google، أو بمفتاحك الخاص لـ Claude أو OpenAI.',
  setupOnPhone: 'محلياً على هذا الهاتف',
  setupOnPhoneReady: 'جاهز: Google Gemma',
  setupOnPhoneSub: 'نموذج Google Gemma بدون مفتاح، بخصوصية تامة ويعمل بدون إنترنت · 2.5 غيغابايت.',
  done: 'تم',
  later: 'لاحقاً',
  yourAiKeys: 'مفاتيح الذكاء الاصطناعي',
  keyStepIntro: 'تتناوب المفاتيح المجانية تلقائياً عند الانشغال، بينما لا يُستخدم المزود المدفوع إلا عند تفعيله ويجيب أولاً.',
  freeLabel: 'مجاني',
  paidLabel: 'مدفوع',
  addAKey: 'إضافة مفتاح',
  keyAdded: 'مفتاح مضاف',
  keyFromPc: 'مفتاح منسوخ من حاسوبك',
  keyOnPc: 'مفتاح متاح على حاسوبك',
  stateOn: 'مفعّل',
  stateOff: 'متوقف',
  useProvider: (name: string) => `استخدام ${name}`,
  costWarnTitle: 'قد يترتب على هذا رسوم مالية.',
  costWarnBody: (name: string) => `خدمة ${name} مدفوعة، وتُحتسب كل إجابة من رصيد حسابك هناك. تأكد من توفر رصيد كافٍ.`,
  copyingFromPc: 'جارٍ نسخ المفتاح من الحاسوب…',
  yesUseProvider: (name: string) => `نعم، استخدم ${name}`,
  keepOff: 'إبقاءه متوقفاً',
  openAndSignIn: (name: string) => `افتح ${name} وسجّل الدخول.`,
  openProvider: (name: string) => `فتح ${name}`,
  tapMakeKeyPrefix: 'اضغط على ',
  tapMakeKeySuffix: '، وامنحه أي اسم ثم انسخ المفتاح.',
  comeBackPaste: 'عد إلى هنا والصق المفتاح.',
  pasteMyKey: 'لصق المفتاح',
  typeKeyHere: 'أو اكتبه هنا',
  aiKeyAria: 'مفتاح الذكاء الاصطناعي',
  addBtn: 'إضافة',
  keyStaysLocal: 'يُحفظ المفتاح مشفراً على هذا الهاتف ولا يُرسل إلا لتلك الخدمة فقط.',
  removeThisKey: 'حذف هذا المفتاح',
  badKeyFormat: 'هذا ليس مفتاح ذكاء صالحاً. تبدأ المفاتيح بـ: OpenRouter sk-or- أو NVIDIA nvapi- أو Google AQ./AIza أو Claude sk-ant-api أو OpenAI sk-proj-.',
  checkingKey: 'جارٍ التحقق…',
  linkPcFirstForKey: 'اربط حاسوبك أولاً لنسخ مفتاحه، أو أضف مفتاحاً بالأسفل.',
  connectPcFirstForKey: (name: string) => `اتصل بحاسوبك أولاً لنسخ مفتاح ${name}، أو أضف مفتاحاً بالأسفل.`,
  signInNotes: {
    openrouter: 'مجاني ولا يتطلب بطاقة بنكية.',
    nvidia: 'مجاني؛ قد يطلب رقم هاتفك للتحقق.',
    google: 'مجاني وبدون بطاقة وممتاز للصور. في الخطة المجانية قد تستخدم Google البيانات لتحسين خدماتها.',
    claude: 'تدفع لشركة Anthropic مقابل استهلاكك.',
    openai: 'تدفع لشركة OpenAI مقابل استهلاكك.',
  },
  gemmaIntro: 'يعمل نموذج Google Gemma 4 E2B مباشرة على هاتفك: خصوصية كاملة بدون حساب ويعمل في وضع الطيران. يتطلب 2.5 غيغابايت واتصال Wi-Fi للتحميل مرة واحدة.',
  gemmaLowMem: 'ذاكرة هذا الهاتف محدودة، لذا قد يعمل Gemma ببطء. يُنصح باستخدام مفتاح سحابي مجاني هنا.',
  gemmaChecking: 'جارٍ التحقق من الملف المحمّل…',
  gemmaDownloading: (pct: number) => `جارٍ التحميل… ${pct}%`,
  gemmaWaitingWifi: 'بانتظار الاتصال بالإنترنت. سيُستأنف التحميل تلقائياً.',
  cancelDownload: 'إلغاء التحميل',
  gemmaReadyStatus: 'جاهز للعمل على هذا الهاتف.',
  gemmaFirstCheck: 'الإجابة عبر Gemma أولاً قبل المفاتيح السحابية (أبطأ، خصوصية تامة)',
  deleteModelBtn: 'حذف النموذج (2.5 غيغابايت)',
  gemmaFailed: 'لم يكتمل التحميل. تحقق من المساحة والإنترنت ثم حاول مجدداً.',
  downloadGemmaBtn: 'تحميل النموذج (2.5 غيغابايت عبر Wi-Fi)',

  // PhoneLink & Scanner & OtherAi
  howUltronRuns: 'طريقة تشغيل ألترون',
  modeStandalone: 'مستقل على الهاتف',
  modeLinkedPc: 'مرتبط بحاسوبي',
  runsAloneHint: 'يعمل ألترون على هذا الهاتف بمفرده.',
  linkedStatus: (host: string) => `متصل بـ ${host}. يشارك نفس العقل والأدوات وسجل المحادثة مع حاسوبك.`,
  pcNotAnsweringHint: 'حاسوبك لا يستجيب حالياً، لذا يعمل ألترون محلياً على الهاتف حتى يعود الاتصال.',
  scanInstructionsHint: 'على حاسوبك، افتح Ultron ثم الإعدادات > Phone > Pair my phone وامسح رمز QR الظاهر.',
  scanNewCode: 'مسح رمز جديد',
  scanQrCode: 'مسح رمز QR',
  typeItInstead: 'إدخال البيانات يدوياً',
  pcAddressLabel: 'عنوان الحاسوب (Tailscale)',
  pairingKeyLabel: 'مفتاح الاقتران (من الحاسوب)',
  saveAndConnect: 'حفظ واتصال',
  forgetPcBtn: 'إلغاء ربط الحاسوب ومسح مفاتيحه',
  withoutPcClouds: (names: string, copied: boolean) =>
    `بدون الحاسوب: ${names}${copied ? ' (مفاتيح منسوخة من حاسوبك)' : ''}.`,
  withoutPcNeedKey: 'بدون الحاسوب، يحتاج ألترون إلى مفتاح ذكاء مجاني أو نموذج Gemma على الهاتف.',
  badTailnetError: 'استخدم عنوان https://…ts.net الظاهر على حاسوبك.',
  emptyPairKeyError: 'أدخل مفتاح الاقتران الظاهر على حاسوبك.',
  otherAiIntro: 'لأي خدمة ذكاء اصطناعي متوافقة مع OpenAI. يبقى مفتاحك محفوظاً على الهاتف ولا يُرسل إلا لذلك العنوان.',
  apiKeyLabel: 'مفتاح API',
  modelLabel: 'اسم النموذج (Model)',
  apiAddressLabel: 'عنوان الخدمة (API URL)',
  saveBtn: 'حفظ',
  savedPrefix: 'تم الحفظ. ',
  otherAiCostHint: 'قد تكون الخدمة مدفوعة، لذا تبقى متوقفة حتى تفعلها من قسم الذكاء والمفاتيح.',
  scanDialogLabel: 'امسح الرمز الظاهر على حاسوبك',
  closeScanner: 'إغلاق الماسح',
  scanHeader: 'امسح رمز الحاسوب',
  linkConfirmAria: 'ربط هذا الهاتف؟',
  linkConfirmTitle: 'الربط بهذا الحاسوب؟',
  linkConfirmBody: 'سيستخدم ألترون عقل وأدوات هذا الحاسوب ويشارك المحادثات وينسخ مفاتيح الذكاء إلى الهاتف. وافق فقط إذا كان حاسوبك.',
  yesLinkIt: 'نعم، اربط الآن',
  noBtn: 'لا',
  notUltronQr: 'هذا ليس رمز اقتران ألترون. من حاسوبك افتح: الإعدادات > Phone > Pair my phone.',
  cameraPermDenied: 'يحتاج ألترون إلى إذن الكاميرا. اسمح به من إعدادات أندرويد > التطبيقات > Ultron > الأذونات.',
  scannerFailed: 'تعذر تشغيل الماسح الضوئي. اختر «إدخال البيانات يدوياً».',

  // Vision camera
  cameraRegion: 'الكاميرا',
  whichCamera: 'اختيار الكاميرا',
  camBack: 'الخلفية',
  camFront: 'الأمامية',
  camBoth: 'معاً',
  bothCamsFailed: 'لا يدعم هذا الهاتف تشغيل الكاميرتين معاً، تم التحويل للكاميرا الخلفية.',
  noSuchCam: (side: 'front' | 'back') =>
    side === 'front' ? 'لا تتوفر كاميرا أمامية في هذا الهاتف.' : 'لا تتوفر كاميرا خلفية في هذا الهاتف.',
  camStartFailed: 'تعذر تشغيل الكاميرا. أغلق تطبيقات الكاميرا الأخرى وحاول مجدداً.',
  visionAsks: [
    ['ما هذا؟', 'ما هذا الذي يظهر في الصورة؟'],
    ['ترجم النص', 'ترجم النص الظاهر أمامك إلى لغتي واذكر لغة النص الأصلية.'],
    ['السعرات الحرارية', 'قدّر السعرات الحرارية في هذا الطعام لكل صنف مع الإجمالي.'],
    ['فحص النبات', 'افحص هذا النبات وحدد أي مشكلة أو آفة وكيفية علاجها.'],
  ],

  // Updates
  closeDownloadContinues: 'إغلاق مع استمرار التحميل في الخلفية',
  downloadProgressLabel: 'التحميل',
  updateHereTitle: (v: string) => `تحديث ألترون ${v} متاح الآن`,
  updateSizeFine: (mine: string, mb: number) => `إصدارك الحالي ${mine} · حجم التحديث ${mb} ميغابايت.`,
  updateReadyFine: 'اكتمل التحميل. سيطلب منك أندرويد تأكيد التثبيت.',
  updateKeepFine: 'ستبقى إعداداتك ومفاتيحك وذاكرتك محفوظة. في المرة الأولى قد يطلب أندرويد السماح بالتثبيت من ألترون.',
  downloadingBtn: 'جارٍ التحميل',
  installBtn: 'تثبيت',
  tryAgainBtn: 'إعادة المحاولة',
  installNowBtn: 'تثبيت الآن',
  hideBtn: 'إخفاء',
  checkingUpdates: 'جارٍ التحقق…',
  downloadingPct: (v: string, pct: number) => `جارٍ تحميل ${v}، ${pct}%`,
  readyForYou: (v: string) => `الإصدار ${v} جاهز للتثبيت`,
  haveNewest: 'لديك أحدث إصدار بالفعل',
  autoUpdatesSub: 'يبحث ألترون عن التحديثات تلقائياً',
  updateBtn: 'تحديث',
  checkUpdatesBtn: 'التحقق من التحديثات',
  githubUnreachable: 'تعذر الوصول إلى GitHub. تحقق من الاتصال بالإنترنت وحاول مجدداً.',

  // System UI notes & Support dialog
  needBrainNote: 'أحتاج إلى محرك ذكاء أولاً: اربط حاسوبك، أو أضف مفتاح ذكاء مجانياً، أو فعّل نموذج Gemma على الهاتف.',
  micPrefix: 'الميكروفون',
  photoGoogleHint: 'يساعد مفتاح Google المجاني في تحليل الصور: الإعدادات > الذكاء الاصطناعي والمفاتيح.',
  cameraBlindAr: 'الكاميرا لا تعرض شيئاً. اسمح بإذن الكاميرا لتطبيق Ultron من إعدادات أندرويد، أو أغلقها وافتحها مجدداً.',
  supportDialogAria: 'دعم ألترون',
  supportWrappedKicker: 'ألترون // ملخص شهرك',
  supportHelloKicker: 'ألترون // أهلاً بك',
  supportStatDone: 'مهمة أنجزتها لأجلك',
  supportStatDays: (days: number) => (days === 1 ? 'يوم عملنا معاً' : 'أيام عملنا معاً'),
  supportStatZero: 'إعلانات أو تعقب أو رسوم إجبارية',
  supportPunchUsed: 'إذا كنتُ مفيداً لك، فهل يستحق ذلك ',
  supportPunchNew: 'مجاني، خاص، وبدون إعلانات. إذا أعجبك، ادعم مطوره بـ ',
  supportStarTitle: '⭐ امنح نجمة على GitHub',
  supportStarBody: 'لا يكلف شيئاً ويساعد الآخرين في اكتشاف المشروع.',
  supportGiveStarBtn: 'امنح نجمة',
  supportFromIndia: 'من الهند · UPI',
  supportChaiTitle: 'شاي أو قهوة ☕',
  supportScanUpi: 'امسح الرمز بأي تطبيق UPI',
  supportOutsideIndia: 'من خارج الهند · عملات رقمية',
  supportCopyAddress: 'نسخ العنوان',
  supportFootPrefix: 'ينضم الداعمون إلى ',
  supportHallOfFame: 'لوحة الشرف ♥',
  supportFootSuffix: '. طُوّر بواسطة شخص واحد، ويبقى ألترون مجانياً للجميع دائماً. ',
  supportMaybeLater: 'ربما لاحقاً',
};

export const phoneStrings = (uiLang: UiLang = 'en'): PhoneStrings => (uiLang === 'ar' ? AR : EN);
