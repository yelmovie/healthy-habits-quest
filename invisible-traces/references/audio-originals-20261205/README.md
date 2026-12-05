# 소리 검사(earshot, 2026-12-05)로 고치기 전 원본

| 파일 | 원본 | 고친 것 | 고친 뒤 |
|---|---|---|---|
| `el-intro-1.mp3` | -16.5 LUFS, -2.2 dBTP | +4.0 dB, 리미터 -2.4 dBFS, mp3 96k 모노 | -13.5 LUFS, -2.5 dBTP |
| `el-title-1.mp3` | -16.5 LUFS, -5.9 dBTP | +3.1 dB | -13.8 LUFS, -3.1 dBTP |
| `el-recall-2.mp3` | -13.4 LUFS, -0.8 dBTP | 리미터 -2.4 dBFS | -14.0 LUFS, -2.2 dBTP |
| `story/intro-film.mp4`(원본은 커밋 `ab784a2`) | -15.7 LUFS, -0.6 dBTP | 오디오만 -1.2 dB(영상 스트림 그대로) | -16.9 LUFS, -2.1 dBTP |

다른 대사 176줄은 -13.4 LUFS 안팎(±0.8)이라 그대로 두었다. 결과는 `docs/reviews/SCORE-20261205.md` 「소리 검사(earshot)」.
