export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
}

export interface InstallState {
  installed: boolean;
  canPrompt: boolean;
}

type InstallListener = () => void;

const listeners = new Set<InstallListener>();
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
let state: InstallState = { installed: false, canPrompt: false };

function isStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const navigatorWithStandalone = navigator as Navigator & {
    standalone?: boolean;
  };

  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    navigatorWithStandalone.standalone === true
  );
}

function refresh(): void {
  state = {
    installed: installed || isStandalone(),
    canPrompt: deferredPrompt !== null,
  };

  for (const listener of listeners) {
    listener();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    installed = false;
    refresh();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    refresh();
  });

  refresh();
}

export function getInstallState(): InstallState {
  return state;
}

export function subscribeInstall(listener: InstallListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The browser prompt event is single-use, so hand it to the caller and clear
 * it. A later `beforeinstallprompt` event can repopulate it.
 */
export function takeDeferredPrompt(): BeforeInstallPromptEvent | null {
  const event = deferredPrompt;
  deferredPrompt = null;
  refresh();
  return event;
}

export function markAppInstalled(): void {
  deferredPrompt = null;
  installed = true;
  refresh();
}
