# Concept explanation polish - 2026-11-09

## Changes
No existing concept movie player was present. Added an optional illustrated three-scene recall section inside research records, honestly labeled as scenes rather than video. Reuses pathlab, comparison and cough-covered-20261108 art. Explains infection routes, cough etiquette/ventilation and controlled comparison.

- No changes to rewards, progress storage, learning judgments, maps or audio logic.
- No new generated bitmap or replacement movie. Existing imagery inspected and reused.
- No endless decorative motion; short transitions and reduced-motion support.

## Verification
- Mac arm64, Node v24.22.2. 36 project tests passed, build passed. Final log: /tmp/explainer-final-12.log.
- Isolated Chrome profile at 1024x768, 873x580 and 1920x1080. No page errors or document horizontal overflow.
- Representative screenshots: output/concept-explainer-20261109/.
- Opened Start > Research records > Concept scenes through the app. Long records retain vertical scrolling. Reduced motion removes scene reveal animation.

## Limits
Representative concept screens were checked at all three sizes, not every clip in full. Physical tablet/whiteboard and human audio listening were not tested. Deployment is separately coordinated by the series release owner.

## 2026-12-11 update — cough film remade to match P06
The cough-etiquette film (`../films/cough-etiquette/`) was remade (13.5 s, silent) to match the current P06 droplet experiment: same classroom backdrop, `cough-uncovered`/`cough-covered` art, `fx-spray` model shrinking to 30 %, the app's labels (가리지 않음 / 옷소매로 가림 / 함께 있는 친구), its question and its result sentence, naming 「비말」 only at the end. Because it shows the result, research records now open it only after the droplet experiment is done (`conceptRecall(s.labs.done.includes('droplet'))`); before that a locked note appears. Caption text and its `recall-film` voice line are unchanged. Comparison table: `docs/reviews/CONCEPT-FIT-20261211.md`.
