# Cosmic League — 프로젝트 구조

파일을 합쳐서 **JS 11개 + CSS 1개 + index.html** 입니다. 코드 내용은 원본과 동일하고, 각 파일은 원본 파일들을 순서 그대로 이어 붙인 것입니다.
파일 안에서 `▼▼ 이름` 을 검색(Ctrl+F)하면 원본 파일 위치로 갑니다.

## 규칙 (중요)
- 실행 순서는 `index.html` 의 `<script>` 나열 순서입니다. 앞 파일이 만든 전역(CONFIG, Util, Battle …)을 뒤 파일이 씁니다.
- 파일 안의 섹션 순서도 바꾸지 마세요. (예: 구단 화면은 `UI` 가 먼저 있어야 해서 `ui.js` → `club.js` 순서)
- CSS 는 뒤에 있는 규칙이 앞의 규칙을 덮어씁니다. `responsive/*` 섹션은 위치 이동 금지.
- `main.js` 는 항상 마지막입니다.

## JS (로드 순서)
| 파일 | 들어있는 것 |
|---|---|
| `config.js` | util, 맵·게임·전술·리포트/스카웃·전투AI·리그/뉴스·두뇌·구단경제·UI·스킬사용·대회소개 설정 |
| `texts.js` | 마스코트 대사, 뉴스 문구, 담당관 대사·프로필·문자 답장·해금 |
| `fighters.js` | fighter-kit, 파이터 스탯/스킬(core-14, mage-guardian, assassin-hunter), element-fx, sprites |
| `battle.js` | battle-engine, 2대2 증강(augments), arena-renderer |
| `ai.js` | ai-league(3대3), ai-duel(2대2) |
| `league.js` | draft, analyst, tactics, ai-feedback, league-schedule, news, scout-offers |
| `datacenter.js` | match-stats, season-report, my-data, data-center-screen |
| `duel.js` | duel-arena, duel-match-chat |
| `ui.js` | sound-effects, league-home-and-shop, story-worldmap(STORY 글), ui-core, mascot, trophy-art |
| `club.js` | pro-gamers, transfer-market, club-manager, club-market-screens, facility |
| `main.js` | game-flow |

## 무엇을 고치려면
| 하고 싶은 일 | 파일 / 검색어 |
|---|---|
| 밸런스 수치 | `config.js` (`battle-ai-config`, `club-economy-config`) |
| 캐릭터 스탯·스킬 | `fighters.js` |
| 2대2 AI / 3대3 AI | `ai.js` (`ai-duel` / `ai-league`) |
| 전투 규칙·데미지 | `battle.js` (`battle-engine`) |
| 증강 | `battle.js` (`augments`) |
| 담당관 대사·문자 | `texts.js` (`officer-lines` 맨 위 안내 먼저 읽기) |
| 뉴스/마스코트 문구 | `texts.js` (`news-data` / `mascot-config`) |
| 스토리 글·이미지 | `ui.js` (`story-worldmap` 의 `STORY`) |
| 효과음 | `ui.js` (`sound-effects` 의 `SOUNDS`) |
| 화면 디자인 | `css/style.css` (`▼▼ duel/...`, `▼▼ club/...` 등) |
| 폰에서만 이상한 곳 | `css/style.css` (`▼▼ responsive/...`) |

새 파일을 만들면 `index.html` 에 `<script>` 한 줄을 의존 파일 뒤에 추가하세요.
