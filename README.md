# Remotion video

<p align="center">
  <a href="https://github.com/remotion-dev/logo">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://github.com/remotion-dev/logo/raw/main/animated-logo-banner-dark.apng">
      <img alt="Animated Remotion Logo" src="https://github.com/remotion-dev/logo/raw/main/animated-logo-banner-light.gif">
    </picture>
  </a>
</p>

Welcome to your Remotion project!

## Project structure

```text
ai-motion/
├── public/
│   └── audio/              # Sound effects and ambient audio; see CREDITS.md
├── src/
│   ├── components/
│   │   ├── Background.tsx  # Animated backdrop and ambient particles
│   │   ├── Network.tsx     # Nodes, connections, and traveling particles
│   │   ├── Soundtrack.tsx  # Timed audio cues
│   │   └── TitleReveal.tsx # Closing title animation
│   ├── AIMotion.tsx        # Main video composition
│   ├── Root.tsx            # Remotion composition registration
│   ├── index.ts            # Remotion entry point
│   └── theme.ts            # Shared colors, layout, and timing
├── eslint.config.mjs       # ESLint configuration
├── package.json            # Dependencies and project scripts
├── remotion.config.ts      # Remotion configuration
├── skills-lock.json        # Locked Remotion skills
└── tsconfig.json           # TypeScript configuration
```

## Commands

**Install Dependencies**

```console
npm i --loglevel=error
```

**Start Preview**

```console
npm run dev
```

**Render video**

```console
npx remotion render
```

**Upgrade Remotion**

```console
npx remotion upgrade
```

## Docs

Get started with Remotion by reading the [fundamentals page](https://www.remotion.dev/docs/the-fundamentals).

## Help

We provide help on our [Discord server](https://discord.gg/6VzzNDwUwV).

## Issues

Found an issue with Remotion? [File an issue here](https://github.com/remotion-dev/remotion/issues/new).

## License

Note that for some entities a company license is needed. [Read the terms here](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).
