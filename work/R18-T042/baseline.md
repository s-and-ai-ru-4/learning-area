# R18-T042 baseline

URL: http://127.0.0.1:4173/html/multimedia-and-embedding/responsive-images/responsive.html

## Normal load
- Wide (>= 800px): <picture> loads elva-800w.jpg (naturalWidth 800, complete true); <img srcset> loads elva-fairy-800w.jpg (naturalWidth 800, complete true)
- Narrow (< 800px): <picture> loads elva-480w-close-portrait.jpg (480, true); <img srcset> loads elva-fairy-480w.jpg (480, true)
- <picture> switches source at the 800px breakpoint
- Miwok credit link: visible and opens the Flickr page

## Failed asset (elva-fairy-800w.jpg blocked via DevTools request blocking)
- Network: (blocked:devtools); console warning "Request was blocked by DevTools"
- naturalWidth 0, complete true
- Visible result: browser default broken-image icon with raw alt text "Elva dressed as a fairy"
- Fallback message/box: none (no styled fallback)
- Recovery after unblocking without reload: none, image stayed broken until reload
- UI feedback for the failed request: none
