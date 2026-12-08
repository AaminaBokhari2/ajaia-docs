# AI writing help: design and HCI rationale

**What it does.** Select text in a document, open "AI help", and choose one action: improve writing, fix grammar, make shorter, or friendlier tone. The assistant proposes a rewrite; the person decides whether to use it.

## Human-AI interaction principles applied

| Principle | How the product applies it |
| --- | --- |
| The person stays in control | Nothing is changed until they choose Replace. Cancel, Discard and Escape are always available. |
| Show what the AI will act on | The panel states how many words are selected, and the original text is shown next to the suggestion. |
| Make clear it is AI | Suggestions carry an "AI-generated, check before using" label. |
| Easy to correct and undo | Replacing is one editor step, so Ctrl+Z restores the original. "Try again" re-runs the same action. |
| Visibility of system status | A "Working on your text…" state with a Cancel button; a confirmation after replacing. |
| Error prevention and recovery | The actions are disabled until text is selected, with a reason shown. Long selections are explained, and errors say what happened and that the text is unchanged. If the document changes while the AI runs, the replacement is blocked instead of landing in the wrong place. |
| Recognition over recall | Four named actions with one-line hints instead of a free-form prompt box. |
| Consistency and standards | Same buttons and shortcuts as the rest of the editor; Ctrl+Z works as expected. |
| Accessibility | Keyboard operable, focus moves into the panel and returns to the document, status updates are announced (aria-live), and labels are plain language. |
| Respect permissions | Only people who can edit a document can use AI help on it (enforced on the server). |

## Engineering notes

- Provider-agnostic: any OpenAI-compatible API, configured with `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`. With no key set, the feature is hidden and the rest of the app works unchanged, so reviewers never need a paid service.
- The selected text is sent inside `<text>` tags with an instruction to treat it as content, not instructions. Output is inserted as a plain text node, never as HTML.
- Input is limited to 4,000 characters, requests are rate limited per user (in memory, so a shared store would be needed at scale), and calls time out after 20 seconds.
