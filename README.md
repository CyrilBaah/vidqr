<img src="icons/icon128.png" width="64" height="64" alt="VidQR icon" />

# VidQR

Never miss a QR code in a video again. Chrome extension that watches `<video>` elements on any page, decodes QR codes as they appear, and surfaces the link in the popup with a timestamp.


## Load locally

1. Open `chrome://extensions`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked" and select this folder

## Test it

Play any YouTube video that flashes a QR code, or open a local HTML page with a `<video>` tag pointing at a test clip containing a QR code. Within ~1 second of a stable, on-screen QR code, the extension badge should update and the popup should show the decoded link.

See [PRIVACY.md](PRIVACY.md) for the privacy policy.

## Stack

Manifest V3, vanilla JS/HTML/CSS, [jsQR](https://github.com/cozmo/jsQR) (MIT) for local QR decoding. No backend, no network calls — everything runs client-side.
