import { useState, useSyncExternalStore } from 'react';
import {
  getInstallState,
  markAppInstalled,
  subscribeInstall,
  takeDeferredPrompt,
} from '../lib/install';

export function InstallButton() {
  const { installed } = useSyncExternalStore(subscribeInstall, getInstallState);
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (installed) {
    return null;
  }

  const handleInstall = async () => {
    if (showHelp) {
      setShowHelp(false);
      return;
    }

    const promptEvent = takeDeferredPrompt();

    if (!promptEvent) {
      setShowHelp(true);
      return;
    }

    setBusy(true);
    setError('');

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;

      if (choice.outcome === 'accepted') {
        markAppInstalled();
      }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
      setShowHelp(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="install-block">
      <button
        type="button"
        className="install-button"
        onClick={() => void handleInstall()}
        disabled={busy}
        aria-expanded={showHelp}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 4v10" />
          <path d="m8 10 4 4 4-4" />
          <path d="M5 19h14" />
        </svg>
        <span>{busy ? 'Opening install…' : 'Install app'}</span>
      </button>

      {showHelp && (
        <div className="install-help" role="status">
          <p>
            <strong>Install PhraseDecode</strong>
          </p>
          <ul>
            <li>
              <strong>Chrome or Edge:</strong> use the install icon in the
              address bar, or open the browser menu and choose{' '}
              <strong>Install app</strong>.
            </li>
            <li>
              <strong>iPhone or iPad:</strong> in Safari, tap{' '}
              <strong>Share</strong>, then <strong>Add to Home Screen</strong>.
            </li>
          </ul>
          <p className="install-help__note">
            The app then opens like a normal app and works offline.
          </p>
        </div>
      )}

      {error && (
        <p className="install-error" role="alert">
          Could not open the install prompt. {error}
        </p>
      )}
    </div>
  );
}
