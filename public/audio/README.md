# Optional phrase audio

The Listen button uses the browser's `speechSynthesis` API first (`zh-CN`,
rate 0.85). That is the default voice for every seeded phrase.

A bundled file is only a fallback for devices without speech synthesis. Put a
recording here and set the phrase's `audio` property to a public path, for
example:

```json
"audio": "/audio/level-01/l1-01.m4a"
```

The service worker precaches `.mp3`, `.m4a`, `.wav`, and `.ogg` files during a
production build.
