# VidQR Privacy Policy

*Last updated: 2026-06-18*

## Summary

VidQR detects QR codes in videos you watch and shows you the decoded link. All detection happens entirely on your own device. VidQR does not operate any server, and nothing you watch is ever transmitted anywhere.

## What VidQR accesses

- **Video frames on pages you visit.** To detect QR codes, VidQR reads pixel data from `<video>` elements on the active page using your browser's built-in Canvas API. This happens locally, in your browser, using the open-source `jsQR` library.
- **Page URL and title** of the page a QR code was found on, so your history can show you where it came from.
- **The decoded content of the QR code itself** (typically a URL).

## What VidQR never does

- **No frames, images, or video content are ever sent to a server.** VidQR has no backend. There is nothing to send data to.
- **No browsing history is collected.** VidQR only ever records the specific moments a QR code was detected — not general browsing activity.
- **No selling or sharing of data with third parties**, because no data leaves your device in the first place.
- **No account, sign-in, or personal identifiers** are required or collected.

## What gets stored, and where

Detected QR codes (the link, the page title, the page URL, and the video timestamp) are stored in `chrome.storage.local` — a storage area sandboxed to your browser and to VidQR specifically. This data:
- Is **not synced** to any cloud account or device.
- Is **never transmitted** anywhere.
- Is capped at the 50 most recent detections; older entries are automatically discarded.
- Can be cleared at any time via the "Clear History" button in the popup, or by uninstalling the extension.

## Optional anonymous usage counter

VidQR may offer an **opt-in, off-by-default** toggle that reports a single anonymous counter (effectively: "a QR code was detected somewhere, at some point") with no URL, page, or content attached. This exists purely to confirm detection is working across real-world sites — it is never enabled without your explicit action, and contains no information that could identify you or what you watched.

## Permissions VidQR requests, and why

| Permission | Why |
|---|---|
| `activeTab` | To interact with the video on the page you're currently viewing (e.g. seeking to a timestamp). |
| `storage` | To save your QR code history locally, as described above. |
| Host access (all sites) | QR codes can appear in videos on any website, not just YouTube — VidQR needs to be able to run on any page you choose to watch a video on. |

VidQR does not request access to your browsing history, your tabs list, your downloads, your clipboard, or any other browser data beyond what's listed above.

## Changes to this policy

If this policy changes, the "Last updated" date above will change accordingly. Material changes (e.g. anything that would mean data starts leaving your device) would only ever ship as an explicit, opt-in feature — never silently.

## Contact

Questions or concerns: open an issue on the project's GitHub repository, or contact the developer directly via the contact listed on the Chrome Web Store listing.
