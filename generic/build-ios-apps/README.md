# build-ios-apps

Build, run, debug, and profile iOS apps on Simulator: App Intents, launch/runtime debugging, ETTrace performance traces, leak/memgraph capture, a SwiftUI preview browser, and shared SwiftUI patterns (Liquid Glass, performance audits, UI patterns, view refactoring). Wholesale-vendored from openai/plugins, including its XcodeBuildMCP server config.

## Install

### Claude Code

```bash
claude plugin install build-ios-apps@gordon-skills
```

### Codex

```bash
codex plugin add build-ios-apps@gordon-codex-skills
```

## Skills

- **ios-simulator-browser** — Mirror an iOS Simulator into the Codex in-app browser and render SwiftUI previews from importable Swift packages in that simulator with hot reload. Use when a user wants to watch or interact with an iOS app in the browser, see a SwiftUI preview outside Xcode Canvas, iterate live on a preview, or capture browser-visible simulator proof.
