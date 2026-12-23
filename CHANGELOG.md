# Changelog

## Unreleased

- `Hamur: Go to Handler / Page` (`hamur.goToHandlerOrPage`) replaces `Hamur: Go to Load / Page`: Hamur has no load files, a page names its data in `reads`.
- The snippet `hreads` replaces `hload`.
- A page in the "Hamur routes" view lists its reads.

## 0.1.0

- The "Hamur routes" view in the explorer, built from `.hamur/routes.json`.
- `Hamur: Go to Load / Page`.
- Snippets `hhandler`, `hmeta` and `hload` for TypeScript and TSX.
- Typegen on a file created, deleted or saved under `app/pages/`, `app/layouts/` or `server/`.
- The dev MCP server of a running `hamur dev`, offered to agents while `.hamur/dev.lock` is live.
