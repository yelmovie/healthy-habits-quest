# 오디오 출처와 개선 기록

2026-11-09 작업 기록. 커밋·외부 배포·기존 파일 삭제 없음.

## 이번 변경

보이지 않는 흔적: 차분한 유리 음색의 조작·탐색·기록 완성 3종을 Web Audio로 직접 합성합니다. 질병을 공포로 표현하는 경보·기침 녹음은 추가하지 않았습니다.

효과음 신규 합성 코드는 이 프로젝트에서 작성했으며 외부 녹음이나 멜로디를 복제하지 않았습니다. 기존 CC0 음원의 원본 라이선스·출처 문서는 그대로 보존합니다. CC0 자산과 앱 자체의 저작권 조건을 혼동하지 않습니다.

## 캐릭터 음성 · 2026-11-18

- 인물 대사·안내·개념 해설·지도 악당 말풍선은 모두 ElevenLabs `eleven_v4`(유료 Creator 요금제, 상업 이용 가능)로 만든 MP3다. 캐릭터 한 명에 목소리 하나: 과학 조사원(관찰 담당) = oki, 기록 파트너(기록 담당) = Sora, 현장 선생님 = Sara Kim, 자국 도깨비 = Deok su. 실제 사람 음성 복제가 아니다.
- 아래 Momo/Supertonic 환영 음성과 2026-11-10 Qwen3-TTS 대사 파일은 더 이상 재생하지 않는다(파일 보존). 줄별 voiceId·requestId·ASR·음량·SHA256은 `VOICE-FILL-20261118.json`.

## NPC 안내 음성

- 기존 파일: `public/assets/audio/npc-welcome.m4a`
- SHA-256: `0e365071d44d3ede442e84debce6f6b6312104ab5dd3ad6b6b7b0090776d9133`
- 기존 제작 기록은 Momo/Supertonic 한국어 환영 음성으로 설명합니다. 이번 작업에서 새 음성을 생성하거나 음성을 복제하지 않았습니다.
- Supertonic 3 공식 모델 조건: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE (OpenRAIL-M). 출력에 관한 6항 및 이용 제한을 따라야 하며 CC0/무저작권으로 표기하지 않습니다.
- 생성 UUID·원본 WAV 및 배포 M4A SHA-256, 생성 시각, 음성 F1, 한국어 대본을 `NPC-VOICE-PROVENANCE.json`에 기록했습니다. 실제 Chrome 디코딩 후 길이 일치, 파형 상관계수 0.998 이상, 화면 자막 완전 일치를 확인했습니다. 원본 OpenRAIL-M 라이선스 전문은 `SUPERTONIC3-LICENSE.txt`에 보존했습니다.
- macOS say를 사용하지 않았고 시스템 음성의 상업적 재배포 권리를 주장하지 않습니다. 마이크·음성 인식·외부 TTS 요청을 추가하지 않았습니다.

## 동작과 범위

사용자가 재생을 누를 때만 NPC가 말합니다. 자막을 유지하며 정지·숨김·닫기/화면 해제 시 재생을 중단합니다. 기존 저장된 소리 설정을 유지합니다. NPC 음성은 홈 환영 1개이며 전체 수업 대사를 녹음한 것이 아닙니다.

## 확인

프로젝트 `npm test`, `npm run build` 통과. 실제 Chrome에서 네 프로젝트 NPC 재생 진행·수동 정지·탭 숨김을 확인했습니다. 10~12번 대화창 닫기도 확인했습니다. JS 오류는 0건입니다. 실제 사람의 청취 품질 판정, iPad/Safari·학교 기기의 오디오 검증은 수행하지 않았습니다.

## 배경음 (2026-11-17 추가)

| 자산 | 사용 위치 | 출처 | 비고 |
| --- | --- | --- | --- |
| 배경음 2곡 (Suno 생성) | audio/bgm/main-theme.mp3 (첫 탭부터 홈·지도·활동 반복), audio/bgm/final-theme.mp3 (엔딩·인증서 1회, 지도 파이널 영상 대화상자가 열린 동안) | 2026-11-17 사용자가 Suno로 생성해 제공. 프롬프트는 _shared/music-prompts-10-16.html | 원본은 invisible-traces/references/suno 보관(Git 제외). 상업 이용 근거: 생성 당시 Suno Premier 유료 요금제(2026-11-18 사용자 확인) |

인물 목소리가 나오는 동안 배경음은 1/4로 줄어든다. 설정의 「배경 음악」을 끄거나(머리글 소리 버튼 포함) 크기를 0으로 하거나 탭을 숨기면 멈춘다. 지도 파이널 영상은 계속 무음이다.

## 효과음 파일 (2026-11-17 추가)

과학34 공통 라이브러리(`_shared/sfx-library-20261117`, 모두 CC0 재확인)에서 감염병 단원에 맞게 겁주지 않는 소리(세정 분무·비누 거품·맑은 차임)만 골라 복사했다. 가공은 앱 안의 음량·재생 속도 조절뿐이다. 조작음(tap)과 탐색음(scan)은 기존 합성음을 그대로 쓰고, 파일을 못 읽으면 각 소리도 합성 차임으로 대신한다.

| 파일 | 사용 위치 | 원본 · 제작자 | 라이선스 | SHA-256 앞 16자 |
| --- | --- | --- | --- | --- |
| `audio/sfx/spray-hiss-03.mp3` | 지도 공격 시작(손소독 분무) | cleaning-spray-single-l-stereo.flac · BeneGe (https://freesound.org/people/BeneGe/sounds/453179) | CC0 (원본 페이지 재확인) | `843e096a230a29b0` |
| `audio/sfx/bubble-02.mp3` | 지도 1타 명중 | bubble_02 · rubberduck (https://opengameart.org/content/40-cc0-water-splash-slime-sfx) | CC0 (원본 페이지 재확인) | `c3bc83266b353f15` |
| `audio/sfx/hit-light-02.mp3` | 지도 2타 명중(재생 속도 0.92) | cartoon pop or drip · AlaskaRobotics (https://freesound.org/people/AlaskaRobotics/sounds/221091) | CC0 (원본 페이지 재확인) | `794b3447b6fd7b23` |
| `audio/sfx/hit-heavy-02.mp3` | 지도 3타 명중 | Loud Pillow Hit 2.wav · saturdaysoundguy (https://freesound.org/people/saturdaysoundguy/sounds/388035) | CC0 (원본 페이지 재확인) | `a1c26243b5a77780` |
| `audio/sfx/villain-exit-04.mp3` | 악당 퇴장(3타 230ms 뒤) | Sparkling Star 01.wav · MATRIXXX_ (https://freesound.org/people/MATRIXXX_/sounds/462095) | CC0 (원본 페이지 재확인) | `820f745f038dc1bb` |
| `audio/sfx/villain-appear-01.mp3` | 새 악당 첫 등장(새 기록 직후 한 번) | Pop 5.ogg · javapimp (https://freesound.org/people/javapimp/sounds/439186) | CC0 (원본 페이지 재확인) | `b0fb8b57cabe178a` |
| `audio/sfx/hurt-bump-01.mp3` | 아군 접촉 움찔(둘 다 닿아도 한 번) | LowHit_01.wav · Faulkin (https://freesound.org/people/Faulkin/sounds/336495) | CC0 (원본 페이지 재확인) | `9b67e7d2c5debc8c` |
| `audio/sfx/correct-01.mp3` | 기록 완성·활동 완료 성공음(기존 합성 차임 대체, 실패 시 합성음) | confirmation_001 · Kenney (https://kenney.nl/assets/interface-sounds) | CC0 (원본 페이지 재확인) | `287d54966793603e` |

모든 악당 격퇴 뒤 승리 징글은 넣지 않았다. 지도 파이널 영상 대화상자가 열리면 파이널 배경음이 바로 시작되어 겹치기 때문이다. 효과음은 설정의 「효과음」(끄면 무음)·인물 목소리 재생 중 정지·탭 숨김 정지를 따른다. 지도 전투음과 정답·기록 소리(success·scan)는 목소리가 나와도 끊기지 않는다(아래 「소리 설정과 차례」).

## 성취 카드 효과음 (2026-11-18 추가)

지도 악당을 물리치고 받는 성취 카드의 소리다. 같은 공통 라이브러리(`_shared/sfx-library-20261117`)에서 그대로 복사했고(재인코딩 없음), 가공은 앱 안의 음량 조절뿐이다. 다른 효과음과 같은 재생기(`src/audio.ts`의 `createResearchAudio`)로 내므로 「효과음」 설정·인물 목소리 중 정지·탭 숨김 정지를 그대로 따른다. 그래서 카드는 악당 퇴장 대사가 끝난 뒤에 연다(아래 「소리 설정과 차례」). 앞 소리(악당 퇴장, 카드 등장)를 끊지 않고 겹쳐 낸다.

| 파일 | 사용 위치 | 원본 · 제작자 | 라이선스 | SHA-256 앞 16자 |
| --- | --- | --- | --- | --- |
| `audio/sfx/wind-whoosh-03.mp3` | 카드가 날아올 때, 칸으로 날아갈 때 | Slow Swosh 40 · qubodup (https://freesound.org/people/qubodup/sounds/60027) | CC0 (원본 페이지 2026-11-17 재확인) | `35286e952e795b77` |
| `audio/sfx/reward-01.mp3` | 카드 공개(별 1~3개) | Fantasy_ui_Button_3.wav · ZenithInfinitiveStudios (https://freesound.org/people/ZenithInfinitiveStudios/sounds/376745) | CC0 (원본 페이지 2026-11-17 재확인) | `b359edf4f8e226f6` |
| `audio/sfx/reward-03.mp3` | 카드 공개(별 4~5개: 홀로·레전드) | Achievement Happy Beeps Jingle · CogFireStudios (https://freesound.org/people/CogFireStudios/sounds/619838) | CC0 (원본 페이지 2026-11-17 재확인) | `009f9d63c7daeec4` |
| `audio/sfx/pickup-01.mp3` | 카드가 칸에 도착 | item-pickup-v1.wav · DeltaCode (https://freesound.org/people/DeltaCode/sounds/678384) | CC0 (원본 페이지 2026-11-17 재확인) | `7c6fa70aee7b6886` |
| `audio/sfx/victory-jingle-01.mp3` | 다섯 장 완성 축하 | Game Success Fanfare Short · el_boss (https://freesound.org/people/el_boss/sounds/677858) | CC0 (원본 페이지 2026-11-17 재확인) | `0c28c5d2c984b207` |

다섯 장 완성 징글은 전체 격퇴 파이널 영상보다 먼저(카드 축하 화면에서) 난다. 축하를 닫아 파이널 대화상자가 열리면 효과음을 끊어 파이널 배경음과 겹치지 않게 했다.

## 소리 설정과 차례 (2026-11-19 추가)

새 음원은 없다. 설정과 재생 차례만 바꿨다.

- 설정: 「소리 피드백」 하나를 「배경 음악」 켜기·끄기 + 「배경 음악 크기」(0~100%, 5% 단위)와 「효과음」(안내 목소리 포함) 켜기·끄기로 나눴다. 머리글 소리 버튼은 둘을 함께 켜고 끈다(하나라도 켜져 있으면 「소리 끄기」).
- 저장: `settings.music`·`settings.sfx`·`settings.musicVolume`. 예전 저장의 `settings.sound`가 꺼짐이면 둘 다 꺼짐, 켜짐이거나 값이 없으면 둘 다 켜짐·크기 30%로 이어받는다(`src/simulation/model.ts`의 `readSettings`). 30%는 나누기 전 고정 크기 0.3과 같다.
- 배경 음악 크기: 재생 크기 = 설정값 ÷ 100, 인물 목소리 중에는 그 1/4. 기본 30% → 0.3 / 0.075(전과 같음).
- 성취 카드: 악당 퇴장 대사가 끝난 뒤에 카드를 연다(대사가 끝나지 않아도 9초 뒤에는 연다). 전에는 퇴장 대사 중에 카드가 열려 카드 등장·공개 소리가 나지 않았다. 카드를 닫은 뒤 퇴장 대사를 한 번 더 읽던 것도 없앴다.
- 정답·기록 소리: 성공음(`correct-01.mp3`)과 탐색음은 바로 이어지는 토스트·화면 대사가 끊지 않는다. 그 대사는 소리가 난 지 0.3초 뒤에 시작한다(`src/audio.ts`의 `voiceWait`).

검증·배포(2026-11-19): `npm run check`, `npm test` 66/66, `scripts/check-flow.mjs` 실제 클릭 완주(로컬 빌드 1280×800·844×390, 운영 1280×800) 통과. 헤드리스 크롬으로 재생 상태를 기록해 확인했다(귀로 듣지는 못함): 새 학생 시작 뒤 메인테마 0.3 재생, 대사 중 0.075, 「배경 음악」 끄면 배경음만 멈춤, 크기 60% → 0.6, 「효과음」 끄면 대사·효과음 호출 0건, 새로고침 뒤 유지, 머리글 버튼으로 둘 다 꺼짐·켜짐, 예전 저장(sound 꺼짐/켜짐) 이어받기, 퇴장 대사 종료 뒤 카드 등장·공개 소리 재생, 성공음 전체 재생 뒤 0.3초에 대사 시작. 설정 창은 1024×768·844×390·1280×800에서 기본·큰 글자 모두 넘침 없음(위 X 0개, 「닫기」 1개, Esc 닫힘). 앱 코드 커밋 `693f469`, Worker 버전 `bb19ee71-bf2c-4e6e-a1e0-317eba3456d7`, 운영 주소 https://healthy-habits-quest.yelsam.workers.dev (`assets/index-JjRG_43c.js`·`index-BJNVgHbR.css`·`index.html` 해시가 빌드와 일치).

## 겹침 정리·지도 발자국·장소 열림 소리 (2026-11-19 2차)

공통 라이브러리(`_shared/sfx-library-20261117`, CC0)에서 그대로 복사했다(재인코딩 없음). 가공은 앱 안의 음량·재생 속도 조절뿐이다.

| 파일 | 사용 위치 | 원본 · 제작자 | 라이선스 | SHA-256 앞 16자 |
| --- | --- | --- | --- | --- |
| `audio/sfx/step-01.mp3` | 지도 발자국(번갈아 1) | Footstep on Stone · sgossner (https://freesound.org/people/sgossner/sounds/197778) | CC0 (원본 페이지 2026-11-17 재확인) | `c77001b9d67b3715` |
| `audio/sfx/step-02.mp3` | 지도 발자국(번갈아 2) | concrete footstep 4 · Yoyodaman234 (https://freesound.org/people/Yoyodaman234/sounds/166506) | CC0 (원본 페이지 2026-11-17 재확인) | `a84873e22e90c19c` |
| `audio/sfx/open-01.mp3` | 장소 열림(잠금 풀림) | maximize_008 · Kenney, Interface Sounds 1.0 (https://kenney.nl/assets/interface-sounds) | CC0 (2026-11-17 재확인) | `97a1d190f691160a` |
| `audio/sfx/twinkle-03.mp3` | 장소 열림(0.12초 뒤 작은 종소리) | Fantasy_ui_Button_2.wav · ZenithInfinitiveStudios (https://freesound.org/people/ZenithInfinitiveStudios/sounds/376746) | CC0 (원본 페이지 2026-11-17 재확인) | `6d64fea3473ec280` |

- 갈래: 전투(분무·명중·퇴장·등장·접촉)·성취 카드·장소 열림 소리는 서로 겹쳐 나고(동시에 4개, 넘으면 가장 오래된 것부터) 클릭·탐색·정답 같은 화면 소리나 발자국에 끊기지 않는다. 화면 소리는 앞의 화면 소리만 끊는다. 인물 목소리가 시작돼도 전투·카드·열림 소리는 끝까지 난다.
- 발자국: 지도에서 주인공이 실제로 움직이는 동안(키를 누르고 있거나 길을 눌러 걸어가는 동안)만 0.3초마다, 두 파일을 번갈아 재생 속도 ±5% 안에서 조금씩 바꿔 낸다. 크기 0.18(대사 1.0 기준), 대사 중 0.09. 자기 채널 하나라 다른 소리를 끊지 않는다. 효과음 끄기·탭 숨김을 따르고 설정·안내창·카드·파이널 창·창문 복구 패널이 열려 있으면 내지 않는다.
- 장소 열림: 미션을 마치고 지도로 돌아와 건물이 되살아나고 다음 장소가 열리는 순간 한 번(open-01 0.5 + twinkle-03 0.4). 앱 메모리의 대기 목록으로 판단해 새로고침·재방문·교사용 전체 열기·다시 실험에서는 나지 않는다. 바로 이어지는 대사는 0.3초 뒤에 시작한다.
- 축하 순서: 악당 명중·퇴장 대사는 명중음 0.3초 뒤에 읽는다(전에는 분무 0.3초 뒤). 다섯 장 완성 징글이 끝날 때까지 지도 파이널 창을 열지 않는다(전에는 축하를 닫자마자 열리며 징글을 끊었다).
- 배경 음악: 대사 중 1/4로 줄이고 되돌리는 것을 0.2초에 걸쳐 바꾼다.
- 타이틀 대사: 앱을 열자마자 브라우저가 막은 타이틀 대사는 「읽은 줄」로 버리지 않고 첫 입력 뒤 한 번 읽는다(그 입력이 화면을 바꾸면 읽지 않는다).
- 파이널 곡이 끝난 뒤: 엔딩·인증서 화면에 머무는 동안 파이널 곡(한 번 재생)이 끝나면 무음으로 두지 않고 메인테마를 평소의 0.45배로 잇는다. 화면을 떠나면 평소 크기. 지도 파이널 창은 전처럼 파이널 곡 반복.
- 악당 대사와 다른 대사: 다른 인물 대사가 나오는 중에 악당 반응 대사가 뜨면 그 대사가 끝날 때까지(최대 2초) 기다렸다가 말풍선이 아직 보이면 읽고, 아니면 건너뛴다. 악당 대사가 나오는 중에 안내 대사가 오면 악당 대사 뒤로(최대 2초) 미룬다. 악당 말풍선 음성은 전부터 말풍선이 사라져도 끝까지 난다(`keep`).

검증·배포(2026-11-19 2차): `npm run check`, `npm test` 69/69. 헤드리스 크롬 상태 기록(귀로 듣지는 못함): 방향키를 누르는 동안 발자국 6번, 간격 299~317ms, 놓으면 다음 걸음 없음, 길 끝에 막히면 그침, 효과음 끄기·설정 창 중 0번. 1·2타 직후 클릭·발자국에도 분무·명중음 끝까지 재생(끊김 0). 3타: 퇴장음 → 퇴장 대사(명중 0.3초 뒤) → 대사 끝난 뒤 카드 → 완성 징글 2.4초 끝까지 → 그 뒤 파이널 창·파이널 곡. 미션 1 완료 뒤 지도에 들어가면 열림 소리 한 번(새로고침·재방문 0번), 이어지는 대사 0.3초 뒤. 대사 중 배경음 0.3 → 0.075가 약 0.2초에 걸쳐 바뀜. 타이틀 대사는 첫 입력 뒤 한 번(시작 버튼이 첫 입력이면 읽지 않음). 엔딩에서 파이널 곡이 끝나면 메인테마 0.135. 앱 코드 커밋 `5341b1e`, Worker 버전 `7be48915-990b-4d11-88dd-bb6b8dc91f1f`, 운영 `assets/index-DRP1lk1G.js`·`index.html` 해시가 빌드와 일치.

## 설정의 소리 항목 · 목소리 분리 (2026-11-20 3차)

새 음원 없음. 설정 창 소리 항목: 「배경 음악」(켜기·끄기) · 「배경 음악 크기」 · 「효과음」(켜기·끄기) · 「효과음 크기」(0~100%, 5% 단위) · 「목소리」(켜기·끄기).

- 저장 키(`settings`): `voice`(기본 켜짐), `sfxVolume`(기본 100). 100%가 3차 전 크기 그대로이고, 모든 효과음·발자국의 gain에 곱한다(0%면 효과음 없음). 두 값이 없는 3차 전 저장은 목소리 = 그때의 효과음 스위치, 효과음 크기 = 100%로 이어받는다.
- 「효과음」은 클릭·정답·탐색·전투·성취 카드·장소 열림·발자국만, 「목소리」는 인물 대사·안내·악당 말풍선 음성만 끈다. 목소리를 끄면 글·말풍선은 그대로 보이고, 대사 중 배경음 줄임도 바로 풀린다. 카드는 퇴장 대사를 기다리지 않고(대사 없음) 기존 시간대로 열린다.
- 헤더 소리 버튼은 배경 음악·효과음·목소리를 한꺼번에 켜고 끈다(하나라도 켜져 있으면 「끄기」).
- 개념 영상(`cough-etiquette-film.mp4`·`.webm`)과 지도 피날레 영상에는 소리 트랙이 없고 `muted`로 재생되므로 영상 소리 줄임은 해당 없음(ffprobe 확인).

검증·배포(2026-11-20 3차): `npm run check`, `npm test` 71/71, `scripts/check-flow.mjs` 실제 클릭 완주(1280×800·844×390) 통과. 헤드리스 크롬 상태 기록(귀로 듣지는 못함): 목소리만 끄면 대사 0번·배경음 0.3 그대로·발자국 0.18, 효과음만 끄면 효과음 0번·대사 재생(배경음 0.075로 줄임), 효과음 크기 50%면 발자국 0.18 → 0.09, 새로고침 뒤 유지, 헤더 버튼은 셋 다. 3차 전 저장(효과음 꺼짐/켜짐/값 없음) → 목소리 꺼짐/켜짐/켜짐, 효과음 크기 100%. 목소리 끈 채 마지막 악당 3타 → 카드 0.8초 뒤 → 완성 징글 끝 → 파이널 곡. 설정 창 1280×800·1024×768·844×390 화면 안, 가로 넘침 없음, 글자 18px 이상, 열 때 목록 맨 위. 앱 코드 커밋 `c387761`, Worker 버전 `fbfd1c2d-b6dc-4fe9-9f0d-8b20566e5611`, 운영 `assets/index-DIPH-zYH.js`·`index.html` 해시가 빌드와 일치.

첫 입력 전 재생 거부(2026-11-20 3차 남은 항목): 새로고침 직후 화면에 보이는 대사(제목 화면 `title-1` 등)는 첫 입력 전에는 재생을 시도하지 않고 미뤄 두며 「읽은 줄」로 소모하지 않는다. 첫 입력 0.4초 뒤 같은 화면에 그 줄이 남아 있고 대화창·다른 대사가 없으면 한 번 읽고, 입력이 화면을 바꿨으면 건너뛴다(`src/ui/narration.ts`). 헤드리스 크롬(`--autoplay-policy=document-user-activation-required`, 귀로 듣지는 못함) 운영 확인: 새 학생 제목 3초 재생 시도 0·거부 0, 제목 빈 곳 탭 → 배경음 뒤 `el-title-1` 1회 재생, 「조사 시작하기」 바로 → 배경음만, 지도 저장 상태 새로고침 3초 시도 0, 콘솔 오류·404 0, `check-flow.mjs` 1280×800 완주(77클릭). 앱 코드 커밋 `691de67`, Worker 버전 `8fb54adf-0061-40c5-8e4d-ccf856c085fb`, 운영 `assets/index-Cul1oe36.js`·`index.html` 해시가 빌드와 일치.

## 활동 효과음(2026-12-01)

활동 화면의 조작마다 다른 소리가 나게 했다(전에는 누르는 소리가 모두 같은 합성음 하나였다). 모두 `_shared/sfx-library-20261117/sfx/`의 CC0 파일을 그대로 복사했고(길이·크기 가공 없음, 라이브러리가 이미 -18 LUFS 안팎·참피크 -2 dBTP 이하로 맞춰 둠), 앱에서는 아래 크기(gain)로 낸다. 목소리가 나오는 동안에는 기존 규칙대로 다른 인터페이스 소리처럼 멈춘다.

| 쓰임(`Cue`) | 파일 | 길이 | 앱 크기 | 원작(모두 CC0) |
|---|---|---|---|---|
| 틀렸을 때 `miss` | `wrong-soft-01.mp3` (2026-12-06부터) | 0.51초 | 0.28 | 코드로 만든 부드럽게 내려가는 두 음(`references/audio-made-20261206/wrong-tone.py`). 예전 `retry-01.mp3`(Kenney `question_002`)는 earshot에서 성공 차임으로 들려 바꿨다. 파일은 그대로 둠 |
| 카드·단서 집기 `pick` | `pickup-02.mp3` | 0.10초 | 0.5 | freesound.org el_boss 「Item or Material Pickup Pop 1 of 3」 |
| 놓기·잇기 `place` | `drop-01.mp3` | 0.24초 | 0.6 | Kenney Interface Sounds `drop_003` |
| 결과가 드러남 `reveal` | `twinkle-02.mp3` | 0.31초 | 0.4 | freesound.org 1urker 「anime.wav」 |
| 창문 열기 `slide` | `open-03.mp3` 뒤 0.1초에 `wind-whoosh-01.mp3` | 0.24초 + 0.44초 | 0.5 / 0.4 | Kenney `maximize_003`, freesound.org qubodup 「Swoosh 15 Windy」 |
| 손 씻기·물 `water` | `water-splash-02.mp3` | 0.24초 | 0.7 | freesound.org VacekH 「water splash 2.wav」 |

원본 주소와 가공 내용은 `_shared/sfx-library-20261117/manifest.json`에 파일마다 있다. 파일을 못 읽으면 기존처럼 짧은 합성음으로 대신한다(`src/audio.ts`의 `NOTES`).
