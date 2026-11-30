## Design system (Figma)

UI is designed first in the Figma library [<App> — Design System](<file url>), which mirrors
<token source> and <component dir>. Workflow, token/component map and publishing:
`docs/design-system.md`.

- For a feature with a Figma frame, implement from that frame via the Figma MCP and reuse the
  mapped components; don't restyle from scratch.
- A PR that adds/changes a component or token also updates the library<, and its Code Connect
  template in `design-system/code-connect/`>.
