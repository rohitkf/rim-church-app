#!/bin/sh
# The Playwright MCP server, for Claude Code (.mcp.json): a browser Claude can drive, to open the
# built app, press things and read the page. Installed at the Owner's word, 12 December 2026.
#
# Pinned, so every session gets the same one. Headless, and its profile kept in memory, so nothing
# of one session's sign-ins is left for the next.
#
# In a Claude Code cloud session the browser is already on the machine at /opt/pw-browsers, and
# nothing may download another (PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD). That Chromium is an older build
# than the one this server's own Playwright expects, so it is named outright; and the session runs
# as root, where Chromium will not start sandboxed. On any other machine neither applies, and the
# server finds or installs its own browser as it normally does.
set -e
if [ -x /opt/pw-browsers/chromium ]; then
  exec npx -y @playwright/mcp@0.0.87 --headless --isolated --executable-path /opt/pw-browsers/chromium --no-sandbox "$@"
fi
exec npx -y @playwright/mcp@0.0.87 --headless --isolated "$@"
