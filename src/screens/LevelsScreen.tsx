import { InstallButton } from '../components/InstallButton';
import { useAppStore } from '../store/useAppStore';

export function LevelsScreen() {
  const levels = useAppStore((state) => state.levels);
  const progress = useAppStore((state) => state.progress);
  const knownCount = Object.values(progress).filter(
    (word) => word.state === 'known',
  ).length;

  return (
    <main className="screen">
      <header className="home-header">
        <p className="eyebrow">Mandarin, in context</p>
        <h1>PhraseDecode</h1>
        <p className="lede">
          Read a phrase. Guess the underlined words. Reveal only when you are
          ready.
        </p>
        <InstallButton />
      </header>

      <section className="principles" aria-label="How it works">
        <div>
          <span className="principle-mark" aria-hidden="true">
            1
          </span>
          <p>Recurring words are underlined.</p>
        </div>
        <div>
          <span className="principle-mark" aria-hidden="true">
            2
          </span>
          <p>Tap one to check your guess.</p>
        </div>
        <div>
          <span className="principle-mark" aria-hidden="true">
            3
          </span>
          <p>Known words disappear from the underlines.</p>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <p className="eyebrow">Your path</p>
          <h2>Levels</h2>
        </div>
        {knownCount > 0 && <span className="count-pill">{knownCount} known</span>}
      </div>

      <nav className="level-list" aria-label="Lesson levels">
        {levels.map((level) => (
          <a className="level-card" href={`#/level/${level.id}`} key={level.id}>
            <span className="level-number" aria-hidden="true">
              {String(level.number).padStart(2, '0')}
            </span>
            <span className="level-copy">
              <strong>{level.title}</strong>
              <span>{level.description}</span>
              <span className="level-meta">
                {level.phraseCount} phrase{level.phraseCount === 1 ? '' : 's'}
              </span>
            </span>
            <span className="level-arrow" aria-hidden="true">
              →
            </span>
          </a>
        ))}
      </nav>

      <p className="offline-note">
        Everything here works offline after your first visit.
      </p>
    </main>
  );
}
