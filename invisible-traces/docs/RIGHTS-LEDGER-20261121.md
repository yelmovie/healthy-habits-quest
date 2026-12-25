# 12 보이지 않는 흔적 · 권리 장부 (2026-11-21)

**요약: 31줄 = 확인됨 29줄(그중 사용자 확인 18줄) · 근거 약함 2줄 · 출처 미확인 0줄.** 파일 수로는 미디어 221개 = 확인됨 219개 · 근거 약함 2개(`favicon.svg`, `map-encounters/map-finale.mp4`) · 출처 미확인 0개. (2026-11-21 3-2a단계: 출처 미확인이던 `villain-left.png`를 Codex 생성 기록과 이었고, 09:25 사용자 확인 「전부 맞아」로 그림 1~16줄·기침 예절 영상 19줄을 확인됨으로 바꿨다. 방법 `_shared/CODEX-IMAGE-RECORDS-20261121.md` 「16곳 전체 확인」.)

- 경로 기준: 앞에 아무것도 없는 경로는 `invisible-traces/` 기준, `../`로 시작하면 저장소 루트(`12 diseases/`) 기준, `_shared/`·`_scratch/`는 `iscreammedia_sc34/` 기준이다.
- 대상: 운영 빌드 `invisible-traces/dist`(2026-11-21 06:54 빌드)에 들어 있는 그림·영상·음악·효과음·목소리·글꼴 221개(`find dist -type f`, `._*` 제외). 코드·HTML·서비스 워커·캐시 목록은 빼고, Phaser 코드 안에 박힌 기본 그림만 한 줄로 넣었다.
- 상태 기준: **확인됨** = 저장소나 `_shared` 기록이 이 파일과 만든 도구·날짜·이용 조건을 함께 묶어 준다. **근거 약함** = 기록은 있지만 도구·날짜·이용 조건 중 하나 이상이 비었거나, 기록이 저장소 밖 작업 폴더(`_scratch`)에만 있다. **출처 미확인** = 이 파일과 출처를 잇는 기록을 찾지 못했다. 추측으로 채우지 않았다.
- 해시 대조(이번에 직접 계산): 효과음 17개, 목소리 126개, `npc-welcome.m4a`, 배경음 2곡(원본 `references/suno`와 같음), 2026-11-10·11-12·11-16·11-18 생성 그림 41개가 기록의 SHA-256과 모두 같다. 2026-11-08 그림 3개는 기록의 바이트 수와 `output/overnight-20261108/*.json`의 해시가 같다.
- 옛 배경 10장의 원본은 이번에 직접 대조했다: 배포 그림과 `image/chatgpt_generated_19~28.png`를 같은 크기(48×27 회색조)로 줄여 비교하면 짝마다 평균 차이 0.2~0.3, 다음으로 가까운 그림은 31 이상이다. 짝은 아래 1·2줄에 적었다.
- 앱 설정의 「정보」에 생성형 이미지 사용 고지가 있다(`docs/ASSET-PROVENANCE-20261108.md`, `docs/WORK_STATUS.md` 2026-10-29~30 절).

## 그림

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 1 | 옛 배경 중 지금 쓰는 5장(1440×810): `assets/school.webp`(19번, 첫 화면·지도 바탕), `classroom.webp`(23번, P01·P02 교실), `restored.webp`(28번, 엔딩 바탕), `pathlab.webp`(24번)·`comparison.webp`(26번, 연구 기록 「개념 세 장면」) | ChatGPT로 만든 그림으로 기록됨(원본 파일 이름 `chatgpt_generated_NN.png`). 크기 줄이기·WebP 변환만 함 | 원본 파일 날짜 2026-10-08. 기록: 「사용자가 제공한 공유 대화」 ChatGPT 공유 링크, 저장소 첫 커밋 `1d49fff`(2026-10-28) | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md`. 예전 칸: 기록 없음(누구 계정·어느 요금제로 만들었는지, 업체 제공 자료인지 적힌 곳이 없음) | `../docs/SCENARIO_DRAFT.md` 10장 「에셋 판단」·「출처」, `../docs/PRD.md` 8장, 원본 `../image/chatgpt_generated_19~28.png`(Git 제외) | 확인됨(사용자 확인) |
| 2 | 옛 배경 중 코드에서 쓰지 않는 5장(1440×810): `condition.webp`(25번), `field.webp`(20번), `impact.webp`(22번), `lab.webp`(21번), `strategy.webp`(27번) | 1줄과 같음 | 1줄과 같음 | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | 1줄과 같음. `src`에서 이 이름으로 그림을 부르는 곳을 찾지 못함 | 확인됨(사용자 확인) |
| 3 | `assets/title-logo.webp`(1300×462, 제목 글자가 그림에 들어 있음) | 1줄과 같은 ChatGPT 그림 29번을 잘라 WebP로 | 2026-10-08 원본, 변환 `scripts/build-title-assets.cjs`, 커밋 `1366f3c`(2026-11-09) | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `scripts/build-title-assets.cjs`, `../docs/SCENARIO_DRAFT.md` 10장 | 확인됨(사용자 확인) |
| 4 | (옛 판, 2026-11-21까지) `assets/title-hero.webp`(264×400), `title-mate.webp`(259×431) — 첫 화면 양쪽 인물. 지금은 4b줄로 바뀜(옛 판은 git 기록에 남음) | 1줄과 같은 ChatGPT 그림 30번(캐릭터 시트)에서 잘라냄 | 2026-10-08 원본, 변환 `scripts/build-title-assets.cjs`, 커밋 `1366f3c` | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `scripts/build-title-assets.cjs`, `../docs/IMAGE_PROMPTS.md`(시트에서 잘라 높이 400px이라고 적음) | 확인됨(사용자 확인) |
| 4b | `assets/title-hero.webp`(713×1100), `title-mate.webp`(674×1100) — 첫 화면 양쪽 인물(2026-11-21 고해상도로 다시 그림) | Codex(GPT 이미지), `gpt-imagegen` 스킬(`gpt-image.sh`, `codex exec`). 참고 그림: 옛 4줄 그림과 `../image/chatgpt_generated_30.png` | 2026-11-21 10시. 프롬프트 `docs/reviews/IMAGE-NEEDS-20261121.md` 3-3a 절과 `../docs/IMAGE_PROMPTS.md` 2·3절, 생성 원본(외장) `.tmp/score-images-20261121/title-hero-1.png`·`title-mate-1.png`, 커밋 `0c5cd64` | GPT 이미지 유료 요금제 — 사용자 확인 2026-11-21 09:25, `_shared/CODEX-IMAGE-RECORDS-20261121.md` | 위 문서·커밋 | 확인됨 |
| 5 | `assets/school-map.webp`(1115×547) — 지도 | ChatGPT 그림 19번을 128색 픽셀 그림으로 변환 | 변환 `scripts/build-map-assets.cjs`, 커밋 `1366f3c`. 「새 생성 이미지는 쓰지 않았다」 | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `scripts/build-map-assets.cjs`, `../docs/WORK_STATUS.md` 「조사 지도 고도화」 | 확인됨(사용자 확인) |
| 6 | `assets/map-team.webp`(192×58, 4칸) — 지도 걷는 두 인물 | ChatGPT 그림 30번에서 잘라 픽셀화, 다리만 뒤집어 걷기 칸을 만듦 | 변환 `scripts/build-map-assets.cjs`, 커밋 `1366f3c` | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `scripts/build-map-assets.cjs` | 확인됨(사용자 확인) |
| 6b | `assets/map-team.webp`(288×58, 6칸) — 6줄 그림 뒤에 기록 파트너(여자아이) 걷기 2칸을 덧붙임(2026-12-10). 파트너가 걷기 그림 없이 미끄러지듯 따라오던 것을 고침 | Codex(GPT 이미지), `gpt-imagegen` 스킬. 참고 그림: 6줄 시트에서 자른 파트너 서 있는 칸·조사원 걷는 칸. 생성 원본 `../image/mate-walk-20261210.png`(1024×1536, 투명 배경, 저장소 밖 원본 폴더)을 ImageMagick으로 54px 높이·48색으로 줄이고 다리만 좌우로 뒤집어 두 칸을 만듦 | 2026-12-10, 1회 생성. `scripts/build-map-assets.cjs`에는 이 두 칸이 없어 그 스크립트를 다시 돌리면 4칸으로 돌아감(스크립트 머리 주석) | GPT 이미지 유료 요금제 — 사용자 확인 2026-11-21(「그림은 Codex … 모두 유료」), 이번 생성은 사용자 요청(2026-12-10 「필요한 스프라이트 시트가 있으면 gpt cli 연결해서 추가 생성」) | 이 줄, `src/game/pixel-map.ts`(`MATE_STEP`) | 확인됨(사용자 요청으로 생성) |
| 7 | `og-image.jpg`(1200×630) — 링크 미리보기 | 3·4줄 그림과 `school.webp`를 코드로 합성(새 그림 없음) | `scripts/build-og-image.cjs`, 커밋 `56b9e08`(2026-11-09) | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `scripts/build-og-image.cjs` | 확인됨(사용자 확인) |
| 8 | 2026-11-08 생성 3장: `water-glass-20261108.webp`, `cough-before-20261108.webp`, `cough-covered-20261108.webp` | `image_gen.imagegen`(Codex 기본 이미지 도구, 모델 이름은 도구가 알려 주지 않음). sharp로 크기·WebP만 | 2026-11-08. 프롬프트·원본 해시 `output/overnight-20261108/asset-provenance.json`, `cough-provenance.json`. 원본 `asset-bank/original/`(Git 제외) | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `docs/ASSET-PROVENANCE-20261108.md` | 확인됨(사용자 확인) |
| 9 | 2026-11-10 생성 3장: `gym-20261110.webp`, `meal-20261110.webp`, `cough-uncovered-20261110.webp` | `image_gen.imagegen` | 2026-11-10. 생성 조건·원본 해시는 문서, 배포 해시는 `docs/reviews/overnight-20261110/asset-verification.json`(일치). 원본은 당시 격리 작업 폴더 | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `docs/ASSET-PROVENANCE-20261110.md` | 확인됨(사용자 확인) |
| 10 | 2026-11-12 생성 6장: `window-closed/open-20261112`, `serving-bowl-20261112`, `personal-plate-20261112`, `handwashing-20261112`, `hand-palm-20261112`(.webp) | `imagegen built-in` | 2026-11-12. 파일마다 프롬프트 요약·원본·해시. 원본 `asset-bank/original/education-20261112/` | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `docs/ASSET-PROVENANCE-20261112.json` | 확인됨(사용자 확인) |
| 11 | 2026-11-16 생성 22장: `water-managed`, `node-book/ball/door`, `impact-self/others/school`, `plan-classroom/cafeteria/gym`, `bg-plaza/gym/classroom/cafeteria/field`, `rel-contact/environment/respiratory/meal`, `wash-palm/back/fingers`(모두 `-20261116.webp`) | `imagegen built-in (Codex, ChatGPT login)` | 2026-11-17 기록. 파일마다 프롬프트 요약·원본·해시. 원본 `asset-bank/original/flow-20261116/` | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `docs/ASSET-PROVENANCE-20261116.json` | 확인됨(사용자 확인) |
| 12 | 성취 카드 10장: `reward-cards/card-1-0~5-4.webp`(640×960), `thumb-*.webp`(96×144) | `imagegen built-in (Codex, ChatGPT login)`, 게임 인물·배경을 참고 그림으로. 틀·별·글자는 코드 | 2026-11-18. 파일마다 프롬프트·원본·해시. 원본 `asset-bank/original/reward-cards-20261118/` | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `docs/ASSET-PROVENANCE-20261118.json`, `../docs/WORK_STATUS.md` 「2026-11-18 성취 카드」 | 확인됨(사용자 확인) |
| 13 | 대화 초상 2장: `dialogue/detective.webp`, `dialogue/recorder.webp`(1024×512, 입 모양 2칸) | 「GPT 기본 이미지 도구 5개 시트 → 9개 투명 2프레임 WebP」(10~13번 공통 작업) | 2026-11-12 작업, 커밋 `05fadfc`(2026-11-13). 파일별 프롬프트 없음. 기록이 저장소 밖에만 있음 | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `_scratch/npc-10-13-20261112/HANDOFF.md`, `_scratch/dialogue-repair-portraits-20261114/REPORT.md` | 확인됨(사용자 확인) |
| 14 | 지도 전투 스프라이트 3장(지금 쓰는 것): `map-encounters/hero-redraw.png`, `ally-redraw.png`, `villain-redraw.png`(672×112, 6칸) | Codex 기본 이미지 도구, 운영 캐릭터를 참고 그림으로 | 2026-11-14, 커밋 `2d7299b`. 공통 프롬프트만 있음. 기록이 저장소 밖에만 있음 | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `_scratch/redraw-12-15-20261114/README.md`, `_shared/MAP-VILLAINS-HANDOFF-20261114.md` 「신규 스프라이트 운영 배포」 | 확인됨(사용자 확인) |
| 15 | 옛 지도 스프라이트 2장(코드에서 안 씀): `map-encounters/hero.png`, `ally.png` | 「12–15 주인공·동료의 6컷은 기존 디자인을 유지한 변형 프레임」 — 재료는 4·6줄과 같은 인물 그림 | 커밋 `2cf1e52`(2026-11-14). 기록이 저장소 밖에만 있음 | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `_scratch/map-encounters-12-16/DELIVERY.md`, `_shared/MAP-VILLAINS-HANDOFF-20261114.md` | 확인됨(사용자 확인) |
| 16 | `map-encounters/villain-left.png`(672×112) — 코드에서 안 씀(지금은 14줄 `villain-redraw.png`) | Codex 내장 이미지 도구(GPT 이미지) 편집본을 잘라 만든 파생본 | 2026-11-13 15:56 UTC Codex 세션 `rollout-2026-11-14T00-29-37-01a1d587…`의 `image_gen` 기록 `exec-3c98c9c7…`(「Precise image edit for a static game map mockup…」, 입력 `villains-12-16-v2.png`) → `_scratch/villain-concepts-20261114/map-mockup-work/cutouts-12-16.png`로 복사 → 2026-11-14 01:24 KST 세션 `rollout-2026-11-14T01-24-29-01a1d5b9…`의 Swift 스크립트가 이 시트 첫 칸을 잘라 `12 diseases/invisible-traces/public/assets/map-encounters/villain-left.png`로 저장 → 커밋 `2cf1e52` | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `_shared/codex-image-records-20261121/index.jsonl`, `_scratch/villain-concepts-20261114/map-mockup-work/cutouts-12-16.png` | 확인됨(사용자 확인) |
| 17 | `favicon.svg` | 저장소 안에서 손으로 쓴 SVG(사각형·원·선 3개) | 첫 커밋 `1d49fff`(2026-10-28). 따로 적은 제작 기록 없음 | 기록 없음(도형 세 개뿐이라 위험은 낮음) | `public/favicon.svg` 내용 | 근거 약함 |
| 18 | Phaser 코드 안 기본 그림(`assets/phaser-*.js` 속 data URI 4개) | Phaser 라이브러리 | npm 패키지 | MIT | `node_modules/phaser/package.json` `"license": "MIT"` | 확인됨 |
| 18b | `assets/certificate-frame-20261122.webp`(1600×1131, 83KB) — 인증서 장식 테두리(돋보기·손자국 흔적·비누 펌프·물방울·비누 거품·학교·공책) | GPT 이미지(Codex 내장 이미지 도구, `gpt-imagegen` 스킬). 참고 그림 3장: 05번 인증서 테두리(장식 수준만), 이 앱 `restored.webp`·`title-mate.webp`(그림체·색) | 2026-11-22, 1회 생성. 프롬프트 `docs/certificate-frame-20261122.md`. 원본 `image/certificate-frame-20261122-a.png`(1536×1024, 저장소 밖 원본 폴더)을 A4 가로 비율로 늘려 WebP로 | GPT 이미지 유료 요금제 — 사용자 확인 2026-11-21(「그림은 Codex … 모두 유료」) | `docs/certificate-frame-20261122.md` | 확인됨(사용자 확인) |

## 영상

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 19 | 기침 예절 개념 영상: `cough-etiquette-film.mp4`, `.webm`, `cough-etiquette-film-poster.webp`(13.5초, 소리 없음) | 이 프로젝트에서 HyperFrames로 직접 렌더. 2026-12-11 다시 만든 판의 그림은 8줄 `cough-before/covered`, 9줄 `cough-uncovered`, 11줄 `bg-classroom`, 13줄 `dialogue/recorder`, 34줄 `fx-spray`, 4b줄 `title-mate`(새로 만든 그림 없음), 글꼴은 나눔스퀘어 네오(OFL), 애니메이션 라이브러리 gsap | 2026-11-09 커밋 `ab7d10c`, 2026-12-11 다시 렌더(P06 침방울 실험 화면에 맞춤, `docs/reviews/CONCEPT-FIT-20261211.md`). 기획·검수·렌더 수치 | 영상 자체는 직접 제작(HyperFrames 렌더). 안에 든 그림은 8·9·11·13·34·4b줄과 같이 GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25(「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제」 → 「전부 맞아」), `_shared/CODEX-IMAGE-RECORDS-20261121.md` | `../films/cough-etiquette/SPEC.md`, `REVIEW.md`, `meta.json` | 확인됨(사용자 확인) |
| 20 | 지도 파이널 영상: `map-encounters/map-finale.mp4`(6초, 소리 없음) | ffmpeg 스크립트로 게임 지도 화면 캡처(1280×800) 한 장에 확대·글자를 얹음. 글자는 macOS 시스템 글꼴 `AppleSDGothicNeo.ttc` | 2026-11-14, 커밋 `718f5ff`. 기록이 저장소 밖에만 있음 | 지도 그림(5·14줄)의 조건을 따름. 시스템 글꼴로 구운 글자의 배포 조건은 기록 없음 | `_scratch/stage-villain-dialogue/movies.py`, 캡처 원본 `_scratch/live-map-contact-review/originals/12-attack.png` | 근거 약함 |
| 20b | 이야기 영상: `story/intro-film.mp4`, `outro-film.mp4`, 포스터 2장(2026-11-21) | 첫 프레임 GPT 이미지(Codex), 움직임 Google Flow Veo 3.1 Fast 2컷(I-1·I-2, 주 계정 PRO)·Gemini 앱 Veo 4컷(I-3·F-2·F-3 주 계정 PRO, F-1 보조 계정 2 유료 — 사용자 확인 2026-11-21, 2026-11-22 11:54 채팅 `c4f675cb09cb5925`, 앱 커밋 `6ee0b6d`), 자막 글꼴 주아체(OFL, `_shared/caption-motion-20261118/fonts`), 새 목소리 3줄 ElevenLabs requestId `uWxyaGGWa1L7QMnl3fIS`·`W8xmUjlWzBJqESOnObfD`·`wgTfDYsGiqzWuQp6ATyk`, 목소리 ElevenLabs(새 3줄 + 앱 기존 4줄), 배경음 게임 Suno 곡, 글자 나눔스퀘어 네오(OFL) | 2026-11-21. 장면별 기록 `docs/story-films-20261121/README.md`(Flow 프로젝트 id, Gemini 채팅 id, ElevenLabs requestId, 프롬프트 파일) | GPT 이미지·Gemini/Flow 영상 유료 요금제 — 사용자 확인 2026-11-21 09:25(「그림은 Codex, 영상은 제미나이, 모두 유료」), ElevenLabs Creator, Suno Premier, OFL | `docs/story-films-20261121/` | 확인됨(사용자 확인) |

## 음악

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 21 | 배경음 2곡: `audio/bgm/main-theme.mp3`, `final-theme.mp3` | Suno(사용자가 생성해 제공) | 2026-11-17. 프롬프트 `_shared/music-prompts-10-16.html`, 원본 `references/suno/main_theme.mp3`·`final.mp3`(Git 제외, 해시 같음) | Suno Premier 유료 요금제(2026-11-18 사용자 확인). 요금제 화면은 저장소에 없음 | `docs/AUDIO-PROVENANCE-20261109.md` 「배경음」, `_shared/voice-provenance-20261118.md` 「요금제」 | 확인됨 |

## 효과음

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 22 | 지도 전투·성공음 8개: `spray-hiss-03`, `bubble-02`, `hit-light-02`, `hit-heavy-02`, `villain-exit-04`, `villain-appear-01`, `hurt-bump-01`, `correct-01`(.mp3) | freesound.org(BeneGe, AlaskaRobotics, saturdaysoundguy, MATRIXXX_, javapimp, Faulkin), opengameart.org(rubberduck), kenney.nl(Kenney) — 파일마다 원본 주소 | 2026-11-17 추가, 원본 페이지 재확인 | CC0 | `docs/AUDIO-PROVENANCE-20261109.md` 「효과음 파일」(SHA-256 앞 16자 일치) | 확인됨 |
| 23 | 성취 카드 5개: `wind-whoosh-03`, `reward-01`, `reward-03`, `pickup-01`, `victory-jingle-01`(.mp3) | freesound.org(qubodup, ZenithInfinitiveStudios, CogFireStudios, DeltaCode, el_boss) | 2026-11-18 추가, 원본 페이지 2026-11-17 재확인 | CC0 | 같은 문서 「성취 카드 효과음」(해시 일치) | 확인됨 |
| 24 | 발자국·장소 열림 4개: `step-01`, `step-02`, `open-01`, `twinkle-03`(.mp3) | freesound.org(sgossner, Yoyodaman234, ZenithInfinitiveStudios), kenney.nl(Kenney Interface Sounds 1.0) | 2026-11-19 추가, 원본 페이지 2026-11-17 재확인 | CC0 | 같은 문서 「겹침 정리·지도 발자국·장소 열림 소리」(해시 일치) | 확인됨 |

파일이 없는 소리: 조작·탐색 소리 일부는 Web Audio로 코드에서 직접 합성한다(같은 문서 「이번 변경」). 외부 녹음·멜로디를 쓰지 않았다고 적혀 있다.

## 목소리

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 25 | 인물 대사·안내·개념 해설·악당 말풍선 84줄: `audio/voices/el-*.mp3`(아래 26줄 2개 제외) | ElevenLabs `eleven_v4`, 라이브러리 목소리 oki·Sora·Sara Kim·Deok su(실제 사람 복제 아님) | 2026-11-18. 줄마다 voiceId·generationId·글·ASR·음량·SHA-256 | Creator 유료 요금제(연간), 상업 이용 가능 — 기록과 사용자 확인 | `docs/VOICE-FILL-20261118.json`, `_shared/voice-provenance-20261118.md` 「요금제」 | 확인됨 |
| 26 | 첫 화면·홈 대사 2줄: `el-intro-1.mp3`, `el-title-1.mp3` | ElevenLabs `eleven_v4`, oki·Sora - versatile | 2026-11-12. 줄마다 generationId·SHA-256(일치) | 이 JSON에는 요금제 문구가 없음. `_shared` 기록에 「2026-11-17까지 생성분 Starter(유료), 사용자 확인」 | `docs/NPC-DIALOGUE-20261112.json`, `_shared/voice-provenance-20261118.md` | 확인됨 |
| 27 | 옛 Qwen 목소리 40개(코드에서 안 씀): `audio/voices/intro-1.mp3`, `title-1.mp3`, `p01-q.mp3` … `restore-3.mp3` | 로컬 모모(Momo)의 Qwen3-TTS-12Hz-1.7B-VoiceDesign 프리셋 목소리(실제 사람 아님) | 2026-11-10. 줄마다 모델·시드·UUID·ASR·SHA-256(일치) | Apache-2.0(Qwen3-TTS) | `docs/VOICE-PROVENANCE-20261110.json`, `docs/VOICE-FILL-20261118.json` `unusedOldFiles` | 확인됨 |
| 28 | 옛 환영 음성 `audio/npc-welcome.m4a`(코드에서 안 씀) | 모모 로컬 Supertonic 3, 목소리 F1 | 2026-11-07, UUID·원본/배포 SHA-256(일치) | OpenRAIL-M(사용 제한 조항 있음, CC0 아님). 원문 보관 | `docs/NPC-VOICE-PROVENANCE.json`, `docs/SUPERTONIC3-LICENSE.txt`, `docs/AUDIO-PROVENANCE-20261109.md` 「NPC 안내 음성」 | 확인됨 |

## 글꼴

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 29 | `fonts/NanumSquareNeoTTF-bRg.woff2`, `NanumSquareNeoTTF-cBd.woff2`(+ `NanumSquareNeo-OFL.txt`, `README.md`) | 네이버 나눔스퀘어 네오 공식 패키지, 고치지 않음 | 2026-11-10 내려받음. 받은 주소 README에 있음 | SIL Open Font License 1.1, 원문 동봉(글꼴 자체 판매만 금지) | `public/fonts/README.md`, `public/fonts/NanumSquareNeo-OFL.txt` | 확인됨 |

## 메모

- 납품본을 묶을 때 빼면 깔끔한 미사용 파일 49개: 2줄 5장, 15줄 2장, 16줄 1장, 27줄 40개, 28줄 1개. 빼도 화면은 바뀌지 않지만, 빼기 전에 빌드 JS·CSS에서 이름을 한 번 더 찾아 확인한다. 이 장부 작업에서는 지우지 않았다.
- 9줄 그림의 원본 PNG는 기록상 「격리 작업 폴더」에 있었고 지금 `asset-bank/original/`에는 없다. 해시 기록은 저장소 안에 있다.
- `_shared/voice-provenance-20261118.md`는 12번 `AUDIO-PROVENANCE-20261109.md`를 「지금 파일과 맞지 않는 낡은 기록」으로 적었다. 이 문서의 2026-11-18 절 이후는 지금 파일과 맞고, 앞쪽 2026-11-09 절(합성 효과음·Supertonic 환영 음성)은 그때 기록이다.
- 저장소 루트의 `../thumbnails/`(16×8·1×1 썸네일)과 `../image/`·`../files/` 원본은 운영 빌드에 들어가지 않아 이 장부에서 뺐다.

## 사용자 확인과 저장소 증거가 어긋나는 줄 (덮어쓰지 않고 보고만)

- 19줄 기침 예절 영상: 사용자 확인은 「영상은 제미나이」지만 저장소 기록은 이 프로젝트에서 HyperFrames로 직접 렌더한 영상이다(`../films/cough-etiquette/`). 증거대로 「직접 렌더」로 두고, 재료 그림만 사용자 확인으로 채웠다.
- 20줄 지도 파이널 영상: 제미나이가 아니라 ffmpeg 스크립트로 지도 캡처에 글자를 얹은 영상이다(`_scratch/stage-villain-dialogue/movies.py`). 지도 그림은 사용자 확인으로 풀리지만, 구워 넣은 macOS 시스템 글꼴 글자의 배포 조건이 남아 「근거 약함」 그대로다.
- 17줄 `favicon.svg`: 생성 그림이 아니라 손으로 쓴 SVG라 이 확인의 범위가 아니다. 제작 기록이 없어 「근거 약함」 그대로(도형 세 개라 위험은 낮음).

## 사용자가 줘야 하는 자료

1. ~~옛 ChatGPT 그림 30장의 출처~~ — 2026-11-21 사용자 확인으로 풀림(1~7·15·16줄). 납품 증빙으로 요금제 화면 캡처를 붙이면 더 좋다.
2. ~~ChatGPT(Codex 이미지 도구) 요금제~~ — 2026-11-21 사용자 확인으로 풀림(8~14줄). 납품 증빙으로 요금제 화면 캡처만 남긴다.
3. **ElevenLabs 요금제 화면이나 영수증**: 2026-11-12 생성분(Starter)과 2026-11-18 생성분(Creator 연간). 장부는 이미 「확인됨」(사용자 확인 문장)이고, 화면은 납품 증빙용.
4. **Suno Premier 요금제 화면이나 영수증**: 2026-11-17 배경음 생성 시점. 납품 증빙용.
5. ~~`villain-left.png` 출처~~ — 2026-11-21 Codex 생성 기록으로 이어짐. 쓰지 않는 파일이라 납품본에서 빼도 된다.
6. (결정) **지도 파이널 영상 글자 글꼴**: macOS 시스템 글꼴로 구운 글자를 그대로 둘지, 나눔스퀘어 네오로 다시 구울지. 이것만 남은 「근거 약함」 영상 줄을 푼다.

## 2026-11-22 점검 (판매 준비)

- 표 31줄 가운데 확인됨 29줄, 근거 약함 2줄(17 `favicon.svg`, 20 지도 파이널 영상의 시스템 글꼴 글자), 출처 미확인 0줄, 빈 칸 0줄. 사용자 확인(그림은 Codex, 영상은 제미나이, 모두 유료)으로 채울 수 있는 줄은 이미 채워져 있어 새로 채운 줄이 없다.
- 두 줄이 남는 이유: 17은 생성 그림이 아니라 손으로 쓴 SVG이고, 20은 글자를 구운 macOS 시스템 글꼴의 배포 조건 기록이 없다. 둘 다 사용자 확인의 범위 밖이라 고치지 않았다.
- 이야기 영상 줄(20b)은 2026-11-22 파이널 장면 F-1의 Gemini 영상 교체(`6ee0b6d`)까지 반영되어 「임시 판」으로 남은 줄이 없다(`docs/story-films-20261121/README.md`와 일치).
- 사용자 자료 대기: OpenAI·ElevenLabs Creator·Suno Premier·구글 AI Pro(Flow·Gemini 앱) 요금제 화면 사본, 지도 파이널 영상 글꼴 결정.

## 2026-11-30 추가 (지도 고도화)

| 32 | `assets/map-ui/*.webp` 39장: 장소 메달 5·이름판·돋보기·반짝이·구름(medals), 능력 버튼 3·수첩 아이콘·자물쇠·체크·도장·화살표·보석(buttons), 빛줄기·빛다발·형광 손자국·발자국·반짝이·빛 고리·별·빛 방울·비눗방울(fx), 안개 4(fog), 수사 수첩(notebook), 복구 소품 5·축하 장식(props), 탐정단 기념탑(monument) | Codex 내장 GPT 이미지(`gpt-imagegen` 스킬, 사용자 ChatGPT 유료 요금제). 지도 그림과 사용자가 승인한 시안(`_scratch/map-ideas-20261129/p12-sample.png`)을 참고 그림으로 붙임. 시트 7장을 `scripts/build-map-ui-assets.cjs`로 낱장 webp로 자름(검은 배경 시트는 밝기를 알파로) | 2026-11-30 생성. 외장 원본 시트 `.tmp/map-upgrade-20261130/gen/{medals,buttons,fx,fog,notebook,props,badge-monument}.png`(저장소 밖), 내장 임시 원본은 적용 확인 뒤 삭제 | 그림 1~16줄과 같은 생성 그림 조건 | `docs/MAP-UPGRADE-20261130.md` |

- 그림에 글자는 없다. 장소 이름·수첩 제목은 코드가 올린다. 병원체를 그린 그림은 없다(형광 손자국·발자국은 모형 흔적).

## 2026-12-01 추가 (세부 활동 고도화)

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 33 | 장소 그림 3장(1440×810): `assets/site-classroom-20261201.webp`(P01·P02 교실: 닫힌 창문, 가리지 않고 기침하는 친구, 벽시계), `site-gym-20261201.webp`(함께 잡은 공, 맨손으로 간식, 풀린 운동화 끈), `site-cafeteria-20261201.webp`(자기 숟가락을 함께 먹는 음식에, 쓰지 않은 국자, 모서리가 접힌 급식표) | Codex 내장 GPT 이미지(`gpt-imagegen` 스킬, 사용자 ChatGPT 유료 요금제). 참고 그림: `asset-bank/original/flow-20261116/plan-*.png`, `bg-*.png`(그림체·인물) | 2026-12-01 18:41~18:45 생성. 프롬프트 `.tmp/activity-polish-20261201/gen/queue.sh`, 원본 `.tmp/activity-polish-20261201/gen/site-*.png`(저장소 밖). 크기만 줄여 WebP로(`scripts/build-map-ui-assets.cjs`). SHA-256 앞 16자리: 교실 `7064d4695d5b3a9c`, 체육관 `38c9123a5fa4bb3c`, 급식실 `cb627791f7030d88` | 그림 1~16줄과 같은 생성 그림 조건 | `docs/ACTIVITY-POLISH-20261201.md` | 확인됨 |
| 34 | 활동 이펙트 4장: `assets/fx-spray-20261201.webp`(침방울 퍼짐), `fx-haze-20261201.webp`(방 안에 떠 있는 흔적), `fx-wind-20261201.webp`(들어오는 바람), `fx-trace-20261201.webp`(모형 흔적 반짝임) | 33줄과 같은 도구. 검은 바탕 시트 한 장을 밝기를 알파로 바꿔 낱장으로 자름. 참고 그림: `.tmp/map-upgrade-20261130/gen/fx.png`, `rel-respiratory.png` | 2026-12-01 18:46 생성. 원본 `gen/fx.png`. SHA-256 앞 16자리: `0892e05085ef8760`, `569e35b7ccdec19d`, `bcf751dac36a7c5c`, `9a42b58528623271` | 위와 같음 | 위와 같음 | 확인됨 |
| 35 | 활동 소품 3장: `assets/prop-plate-20261201.webp`(빈 접시와 숟가락), `prop-tongs-20261201.webp`(집게와 국자), `prop-bottle-20261201.webp`(이름표 붙은 내 물병) | 33줄과 같은 도구. 투명 바탕 시트 한 장을 낱장으로 자름. 참고 그림: `asset-bank/original/education-20261112/personal-plate.png`, `serving-bowl.png` | 2026-12-01 18:47 생성. 원본 `gen/props.png`. SHA-256 앞 16자리: `d9b8ef3c8cafd708`, `4c0ebba64dee9b7c`, `15f14633f03ddf0c` | 위와 같음 | 위와 같음 | 확인됨 |
| 35b | `assets/shared-before-20261201.webp`(720×468, P06 침 실험의 전 장면: 같은 그릇에 저마다 자기 숟가락을 넣은 손 셋) | 33줄과 같은 도구. 참고 그림: `education-20261112/serving-bowl.png`(같은 그릇·음식), `flow-20261116/rel-meal.png`(구도). 옅은 빛 번짐(낮은 알파)을 지우고 여백을 잘라 WebP로 | 2026-12-01 19:3x 생성. 원본 `gen/shared-before.png`. SHA-256 앞 16자리 `09b910a96797c54d` | 위와 같음 | 위와 같음 | 확인됨 |
| 36 | 활동 효과음 7개: `audio/sfx/retry-01.mp3`(아쉬움), `pickup-02.mp3`(집기), `drop-01.mp3`(놓기), `twinkle-02.mp3`(결과가 드러남), `open-03.mp3` + `wind-whoosh-01.mp3`(창문 열기), `water-splash-02.mp3`(물) | 과학34 공통 CC0 효과음 라이브러리 `_shared/sfx-library-20261117/sfx/`에서 그대로 복사(바이트 같음). 원작: Kenney Interface Sounds(retry·drop·open), freesound.org el_boss(pickup), 1urker(twinkle), qubodup(wind-whoosh), VacekH(water-splash) | 2026-12-01 복사. 파일별 원본 주소·가공 내용 `_shared/sfx-library-20261117/manifest.json`·`CREDITS.md`. SHA-256 앞 16자리: `c445e6e4a49c8cd2`, `e05abc891948889b`, `db64c35b9c0c1fcd`, `1990f3839a7807aa`, `2df894bc3be141c6`, `812a99e4ee44e7de`, `c5e7bd7741ae0475` | CC0 | `docs/AUDIO-PROVENANCE-20261109.md` 「활동 효과음(2026-12-01)」 | 확인됨 |

- 새 그림에 글자·병원체 그림은 없다. 침방울·떠 있는 흔적·반짝임은 보랏빛 모형 표시다. ElevenLabs·Suno로 새로 만든 소리는 없다(CC0 라이브러리에 맞는 소리가 있어 생성하지 않았다). 새로 녹음한 목소리도 없다(음성이 붙은 문장은 고치지 않았다).

## 2026-12-02 추가 (세부 활동 마무리)

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 37 | 새 장면 문제 그림 5장(960×540): `assets/transfer-library/playground/group/twoclass/bus-20261202.webp` | Codex 내장 GPT 이미지(`gpt-imagegen` 스킬, 사용자 ChatGPT 유료 요금제). 참고 그림 `asset-bank/original/flow-20261116/plan-classroom.png`, `bg-plaza.png` | 2026-12-02 11:31~11:37 생성. 프롬프트 `.tmp/activity-finish-20261202/gen/queue.sh`, 원본 같은 폴더 `transfer-*.png`(저장소 밖). 크기만 줄여 WebP로. SHA-256 앞 16자리: library `9445f2b8ef7b3d4d`, playground `c1d372c2ab9a0b61`, group `7b9c6182c98160c3`, twoclass `e2ea3a128d3e3d48`, bus `e70bacd72653b2a5` | 그림 1~16줄과 같은 생성 그림 조건 | `docs/ACTIVITY-POLISH-20261201.md` 9절 | 확인됨 |
| 38 | 안내 음성 92줄: `audio/voices/el-brief-*`(상황 한 줄 10), `el-predict-*-q`(예상 질문 4), `el-hint-*`(오답 안내 2·3단계와 보기별 문장 53), `el-apply-*`(실천 화면 10), `el-relation-seen-*`·`el-p02-done*`·`el-p05-early*`·`el-p06-term-*`·`el-p09-done-2~4`(되짚기 15) | ElevenLabs `eleven_v4`, 기존과 같은 라이브러리 목소리 Sora(`R57C1ECBzXRSHUbNYPYx`, 안내)·oki(`IQt4I2Udet4gAwcFGAlU`, 오답 안내). 공식 API(`_shared/voice-fill-20261118/el_api.py`, Creator 요금제 — `el_api.py check`의 `tier: creator`) | 2026-12-02. 줄마다 requestId·글·받아쓰기·음량·SHA-256: `docs/VOICE-FILL-20261118.json`(date 2026-12-02 줄). 원본 `_scratch/voice-fill-20261118/12-20261202/raw-api` | 기존 25줄과 같은 ElevenLabs 유료 요금제 조건(실제 사람 복제 아님) | 받아쓰기 `_scratch/voice-fill-20261118/12-20261202/asr.jsonl` | 확인됨 |
| 39 | 오답음 1개: `audio/sfx/wrong-soft-01.mp3`(틀렸을 때, `retry-01.mp3` 대신) | 직접 만듦: 코드 합성(녹음·샘플 없음). 생성 스크립트 `references/audio-made-20261206/wrong-tone.py` | 2026-12-06. 기존 오답음이 earshot에서 「성공 차임」으로 들려서 바꿈(`docs/reviews/AUDIO-FIX-20261206.md`). SHA-256 앞 16자리 `d8f2ef9a0ce0c6c4` | 자체 제작(제3자 권리 없음) | 같은 스크립트로 다시 만들면 같은 wav가 나온다 | 확인됨 |

- 새 그림에 글자·병원체 그림은 없다. 아픈 친구를 그리지 않고 빈자리와 쾌유 카드로만 나타냈다(아픈 사람을 탓하지 않는 규칙).
- 음성 92줄 가운데 89줄이 받아쓰기 기준(일치 0.9·끝 구절 0.8)을 넘었다. 남은 3줄은 숫자·영문을 읽은 소리를 받아쓰기가 다르게 적은 것이다: `brief-p09`(「에너지 5로」를 「다섯으로」로 읽게 함), `hint-41`(「사건 1에」 → 「사건 이래」로 받아씀), `hint-45`(「C의」 → 「씨의」). 사람이 들어 확인하지는 못했다.

## 2026-12-24 추가 (열 화면을 아이 눈높이로)

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 40 | 새 그림 36장: 달리기 스프라이트 `assets/run-hero-spray·run-spray·run-hero-wash·run-wash.webp`(손소독제 뿌리기·씻기), 단서 사진 8장 `clue-cl01~08-20261224`, 게시판·단서 상자 `clue-board·clue-case-20261224`, 같은 자리 앞뒤 그림 10장 `now-*·good-*-20261224`, 카드 내기 앞뒤 그림 8장 `round-*-20261224`, 새 장소 3장 `place-library·bus·camp-20261224`, 메달 `medal-places-20261224` | Codex 내장 GPT 이미지(`gpt-imagegen` 스킬, 사용자 ChatGPT 유료 요금제). 참고 그림은 모두 이 게임의 기존 그림(교실·급식실·체육관 장면, 달리기 주인공) | 2026-12-24. 파일마다 프롬프트 요약·원본·SHA-256. 원본 `asset-bank/original/{runner-spray,clues,compare,newplace,rounds}-20261224/`(Git 제외) | GPT 이미지(ChatGPT·Codex) 유료 요금제 — 사용자 확인 2026-11-21 09:25와 같은 조건 | `docs/ASSET-PROVENANCE-20261224.json` | 확인됨 |
| 41 | 안내 음성 250줄: `audio/voices/el-k-*.mp3`, `el-intro-1-v2.mp3`(설명창·문제·할 일·알아낸 것·힌트·새 장소·약속). 옛 206줄은 뺐다(git 기록에 남음) | ElevenLabs `eleven_v4`, 기존과 같은 라이브러리 목소리 Sora(안내)·oki(힌트)·Sara Kim(현장 선생님). 공식 API(`_shared/voice-fill-20261118/el_api.py`, Creator 요금제) | 2026-12-24. 줄마다 requestId·글·받아쓰기·음량·SHA-256: `docs/VOICE-FILL-20261118.json`(date 2026-12-24 줄) | 25줄과 같은 ElevenLabs 유료 요금제 조건(실제 사람 복제 아님) | 같은 JSON의 `asr`·`match` | 확인됨 |

- 새 그림에 글자·병원체 그림은 없다. 보라색 병균은 화면에서 코드로 얹는 모형이다. 뒤 그림은 앞 그림을 고쳐 만들어 습관 하나만 다르고, 아픈 친구를 탓하는 표정이 없다.
- 음성 250줄 가운데 247줄이 받아쓰기 기준(일치 0.9·끝 구절 0.8)을 넘었다. 남은 3줄은 소리가 같은 표기 차이다: `k-q-1`(「병균은」→「병규는」), `k-step-p04-3`(「다 맞히면」→「다 마치면」), `k-recheck-2`(「옮을지」→「올물지」). 사람이 들어 확인하지는 못했다.

## 2026-12-25 추가 (옮는 길 그림, 표정 없는 병균)

| # | 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 경로 | 상태 |
|---|---|---|---|---|---|---|
| 42 | 새 그림 8개: 표정 없는 병균을 넣은 소품 묶음 `assets/run-props-20261225.webp`(병균 1칸만 새 그림)·`run-wash-20261225.webp`(병균 2칸만 새 그림), 「옮는 길 끊기」 그림 `road-sick·road-sick-good·road-friend·road-friend-good·road-stones·road-lawn-20261225.webp`. 옛 묶음 `run-props.webp`·`run-wash.webp`는 뺐다(git 기록에 남음) | Codex 내장 GPT 이미지(`gpt-imagegen` 스킬, 사용자 ChatGPT 유료 요금제). 참고 그림은 모두 이 게임의 기존 그림 | 2026-12-25. 파일마다 프롬프트 요약·원본·SHA-256. 원본 `asset-bank/original/{germ,road}-20261225/`(Git 제외) | 40번과 같은 조건 | `docs/ASSET-PROVENANCE-20261225.json` | 확인됨 |

- 병균은 얼굴이 없는 보라색 모형이다. 옛 병균 그림의 눈썹 찌푸린 얼굴과 어지러운 눈을 뺐다.
