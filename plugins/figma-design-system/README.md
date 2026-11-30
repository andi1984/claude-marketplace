# Figma Design System per Repo

Playbook skill for keeping one Figma library per product in step with its repo, so bigger
features are designed in Figma first and then implemented from the frame.

## Triggers

Auto-activates when setting up a Figma library for a repo, reconciling tokens/components
between code and Figma, writing Code Connect templates for such a library, or implementing a
feature from one of its frames.

## Requires

The official Figma plugin (Figma MCP + its skills `figma-use`, `figma-generate-library`,
`figma-code-connect`, `figma-design-to-code`). This skill decides *what* to build and in which
order; those skills cover the Plugin API.

## What It Covers

- Figma organization for several products on the Professional plan (team → product folder →
  library + feature files) and the plan limits that matter (Code Connect: one library + one
  framework; publish only from folders).
- Discovery of token sources (CSS vars, Tailwind, W3C tokens, Compose theme) and real vs
  pattern-only components.
- Foundations: semantic color collection with theme modes, radius/spacing, text and effect
  styles, scopes and code syntax.
- Components in dependency order with INSTANCE_SWAP icons, SLOT regions and code-signature
  descriptions, plus the Plugin API traps hit in practice.
- Documentation pages, repo-side `docs/design-system.md`, CLAUDE.md rule, parserless Code
  Connect templates and how to publish them.
- Ongoing reconciliation and the design-first feature loop.

## Origin

Distilled from building the Ferrico design system (React/Tauri) as the pilot for Ferrico,
Feedrico, Primico and andi1984.dev.

## Install

```
/plugin install figma-design-system@andi1984-marketplace
```
