# Cosmic League — 프로젝트 구조 안내

JS 와 CSS 를 **기능(도메인)별 폴더**로 나누고 파일 이름을 내용이 보이게 바꿨습니다. 동작은 원본과 동일합니다(로드 순서·CSS 적용 순서를 그대로 유지).

## 1. 가장 중요한 규칙 (순서)

- 이 프로젝트는 빌드 도구 없이 `index.html` 의 `<script>` / `<link>` 순서대로 실행됩니다. **폴더는 분류일 뿐, 실행 순서는 `index.html` 의 나열 순서**입니다.
- **CSS**: 뒤에 있는 규칙이 앞의 같은 우선순위 규칙을 덮어씁니다. 그래서 `css/responsive/*`, `css/battle/command-panel-*.css` 처럼 "덮어쓰기" 성격의 파일은 위치를 바꾸면 화면이 달라질 수 있습니다.
- **JS**: 앞 파일이 만든 전역(`CONFIG`, `Util`, `Battle` …)을 뒤 파일이 씁니다. 새 파일은 **의존하는 파일 뒤**에 추가하세요.
- 파일을 새로 만들면 `index.html` 에 한 줄 추가해야 합니다.

## 2. 무엇을 고치려면 어디를 보나

| 하고 싶은 일 | 파일 |
|---|---|
| 밸런스 수치(전투·AI·구단 돈 등) | `js/config/*.js` (전투 수치: `battle-ai-config.js`, 구단/선수/팬: `club-economy-config.js`) |
| 캐릭터 스탯·스킬 수정 | `js/fighters/roster-*.js` (어느 파일에 있는지는 3번 표 참고) |
| 2대2 AI 조정 | `js/battle/ai-duel.js` |
| 3대3 리그 AI 조정 | `js/battle/ai-league.js` |
| 전투 규칙·데미지 공식 | `js/battle/battle-engine.js` |
| 2대2 증강 추가·수정 | `js/duel/augments.js` |
| 담당관 대사·프로필·문자 추가 | `js/duel/officer/` (먼저 `officer-lines.js` 맨 위 안내 읽기) |
| 뉴스/커뮤니티 문구 추가 | `js/news/news-data.js` |
| 마스코트 대사 추가 | `js/config/mascot-config.js` |
| 스토리 글·이미지 | `js/ui/story-worldmap.js` 의 `STORY` |
| 효과음 추가 | `js/core/sound-effects.js` 의 `SOUNDS` |
| 2대2 화면 디자인 | `css/duel/*.css` |
| 폰 화면에서만 이상한 곳 | `css/responsive/*.css` (+ 해당 기능 폴더의 css) |

## 3. 폴더별 파일 (JS)


**js/core/**

| 파일 | 역할 |
|---|---|
| `util.js` | 공용 작은 함수(clamp, pick 등) — 가장 먼저 로드 |

**js/config/**

| 파일 | 역할 |
|---|---|
| `map-config.js` | 맵 상수(장애물·공원·도로·코어·구역) |
| `game-config.js` | `CONFIG` 생성 + 게임 기본(game·nav·스탯·상태이상·역할·밴픽) |
| `tactics-config.js` | 전술 카테고리·팀 스타일 설정 |
| `report-scout-config.js` | 시즌 리포트 기준값 · 스카웃 제안 설정 |
| `battle-ai-config.js` | 전투 AI 성향(mind) · 지시(orders) · 전투 엔진 수치(battle) |
| `league-news-config.js` | 리그 목록 · 뉴스 · 트로피 설정 |
| `brain-config.js` | CONFIG.brain |
| `club-economy-config.js` | 선수 · 스폰서 · 팬 · 구단 · 도전과제 · 구장 수치 |
| `ui-config.js` | UI 설정 · `CONFIG.fighters` 빈 틀 |
| `skill-use-config.js` | 스킬 사용 조건 보정(skillUse) + 전술 팀 기본값 후처리 |
| `mascot-config.js` | 매니저 마스코트 대사·히트존·페르소나 |
| `tournament-intro-config.js` | MSI·월드 대회 입장 소개 데이터 |

**js/core/**

| 파일 | 역할 |
|---|---|
| `sound-effects.js` | 효과음(Web Audio 합성) — 새 소리는 SOUNDS 에 한 줄 추가 |

**js/fighters/**

| 파일 | 역할 |
|---|---|
| `fighter-kit.js` | 파이터 스킬이 함께 쓰는 도우미(`FKit`) — roster 파일보다 먼저 |
| `roster-core-14.js` | 기본 파이터 14명(전사 위주 + 마법사 2) 스탯·패시브·스킬 |
| `roster-mage-guardian.js` | 마법사 · 수호자 계열 파이터 |
| `roster-assassin-hunter.js` | 암살자 · 사수 계열 + 이후 추가된 다양한 역할 파이터(총 36명) |
| `sprites.js` | 파이터별 도트 스프라이트 생성 |

**js/league/**

| 파일 | 역할 |
|---|---|
| `draft.js` | 밴픽 진행 · AI 밴픽 · AI 전술 (`Draft`) |
| `analyst.js` | 밴픽 분석 담당관 엔진 |
| `tactics.js` | 팀 스타일 프리셋 · 슬롯 전술 · AI 팀 전술 |

**js/datacenter/**

| 파일 | 역할 |
|---|---|
| `match-stats.js` | 경기 기록 집계(승률·상성·밴픽률) (`Stats`) |
| `season-report.js` | 시즌 종합 리포트(패인 분석) (`Report`) |
| `my-data.js` | 데이터 센터 '내 데이터' 집계·화면 (`MyData`) |

**js/club/**

| 파일 | 역할 |
|---|---|
| `pro-gamers.js` | 프로게이머 데이터(등급·성향·연봉·계약) (`Pros`) |
| `transfer-market.js` | FA·이적 시장, 영입·방출·재계약 (`Market`) |
| `club-manager.js` | 구단 자금·선수단·라인업·시즌 정산 (`Club`) |

**js/league/**

| 파일 | 역할 |
|---|---|
| `ai-feedback.js` | AI 피드백 학습(선수 무드) (`Feedback`) |

**js/battle/**

| 파일 | 역할 |
|---|---|
| `battle-engine.js` | 틱 기반 자동 전투 엔진 (`Battle`, DOM 비의존) |

**js/duel/**

| 파일 | 역할 |
|---|---|
| `augments.js` | 2대2 증강 정의(실버·골드·프리즘) (`Aug`) |

**js/battle/**

| 파일 | 역할 |
|---|---|
| `ai-league.js` | 3대3 리그 전투 AI |
| `ai-duel.js` | 2대2 투기장 전용 전투 AI (리그 AI 를 덮어씀) |

**js/league/**

| 파일 | 역할 |
|---|---|
| `league-schedule.js` | 리그 일정·순위·토너먼트(플레이오프·MSI·월드) |

**js/news/**

| 파일 | 역할 |
|---|---|
| `news-data.js` | 뉴스·커뮤니티 문구 데이터 — 문구만 추가하면 적용 |
| `news.js` | 뉴스·커뮤니티 여론·감독 평판·선수 폼/멘탈 (`News`) |

**js/league/**

| 파일 | 역할 |
|---|---|
| `scout-offers.js` | 시즌 종료 스카웃 제안 |

**js/battle/**

| 파일 | 역할 |
|---|---|
| `arena-renderer.js` | 캔버스 경기장 렌더링·이펙트·틱 루프·로그 (`Arena`) |

**js/duel/**

| 파일 | 역할 |
|---|---|
| `officer/officer-lines.js` | 담당관 일반 대사 풀 + **추가·수정 방법 안내(맨 위 주석)** |
| `officer/officer-profile.js` | 담당관 프로필(이름·한마디·항목) |
| `officer/officer-chat-base.js` | 문자 대화 기본(분류·키워드·단계별 답장) |
| `officer/officer-unlocks.js` | 해금 1~10단계(사진 번호·단계 대사·비밀 대사·해금 문자) |
| `officer/officer-chat-replies-v2.js` | 확장 문자 답장 v2(슬롯 {food}{place} 등, 꼬리 문자) |
| `officer/officer-chat-context-v3.js` | 대화 연구 v3(앞 대화 기억·되묻기·맞장구) |
| `duel-arena.js` | 2대2 투기장 본체: 랭크전·균열침공·데이터·담당관 화면 (`Duel`) |
| `duel-match-chat.js` | 랭크전 경기 화면 실시간 채팅·담당관 반응 (`DuelChat`) |

**js/ui/**

| 파일 | 역할 |
|---|---|
| `league-home-and-shop.js` | 리그 홈 화면(배너·일정·바로가기) + 상점 (`LeagueHome`, `Shop`) |

**js/datacenter/**

| 파일 | 역할 |
|---|---|
| `data-center-screen.js` | 데이터 센터 화면(탭 구성) (`DataCenter`) |

**js/ui/**

| 파일 | 역할 |
|---|---|
| `story-worldmap.js` | 아르카디아 월드맵(글·이미지는 STORY 만 수정) (`Story`) |
| `ui-core.js` | 화면 렌더링 공통(리그·팀 편성·상점·경기장), 카드·모달·토스트 (`UI`) |

**js/club/**

| 파일 | 역할 |
|---|---|
| `club-market-screens.js` | 구단 관리 / 이적시장 화면 (`ProUI`) |
| `facility.js` | 구장 꾸미기 (`Facility`) |

**js/ui/**

| 파일 | 역할 |
|---|---|
| `mascot.js` | 화면 왼쪽 아래 떠 있는 매니저 마스코트 (`Mascot`) |

**js/core/**

| 파일 | 역할 |
|---|---|
| `game-flow.js` | 게임 상태·시즌 진행·밴픽·저장·이벤트 라우팅 (`Game`) |

**js/ui/**

| 파일 | 역할 |
|---|---|
| `trophy-art.js` | 트로피 도트 그래픽 (`TrophyArt`) |

> `roster-assassin-hunter.js` 는 파일 상단 주석에는 암살자 6명이라고 적혀 있지만, 이후 계속 추가되어 지금은 사수·수호자·마법사·전사 등 36명이 들어 있습니다(코드는 그대로 두었습니다).

## 4. 폴더별 파일 (CSS)

- **css/base/** — 공통 바탕: 변수·리셋·배경·버튼/칩/탭·모달·토스트·키프레임·상단 바: `background.css`, `components.css`, `keyframes.css`, `modal.css`, `sound-control.css`, `toast.css`, `tokens-reset.css`, `topbar-nav-polish.css`
- **css/league/** — 리그 표·팀 편성·전술·밴픽·리그 선택·스카웃: `ai-feedback.css`, `draft-pickban.css`, `draft.css`, `league-select-trophies.css`, `league-tables.css`, `scout-offers.css`, `tactics-screen.css`, `tactics.css`, `team-build.css`
- **css/fighters/** — 파이터 카드·플립·도감: `fighter-card-flip.css`, `fighter-card.css`, `fighter-codex-detail.css`, `fighter-codex.css`
- **css/battle/** — 경기장·HUD·지휘 패널·분석관 팝업: `analyst-popup-image.css`, `analyst-popup.css`, `command-panel-base.css`, `command-panel-tidy.css`, `command-panel.css`, `match-arena.css`, `match-hud.css`
- **css/club/** — 구단 관리·선수 카드·구장 꾸미기: `facility-people-frame.css`, `facility.css`, `pro-card-flip-details.css`, `pro-common-tags-bars.css`, `pro-detail-market-goals.css`, `pro-player-card-lineup.css`, `pro-responsive.css`
- **css/datacenter/** — 데이터 센터·내 데이터·시즌 리포트: `data-center.css`, `my-data.css`, `season-report.css`
- **css/duel/** — 2대2 투기장(허브·균열침공·증강·담당관·랭크 서버·경기 화면): `augment-ui.css`, `duel-shared-base.css`, `face-off-board-and-officer-select.css`, `hub-and-mode-cards.css`, `hub-phone-landscape.css`, `officer-photo-and-missions.css`, `officer-profile-and-phone-chat.css`, `officer-shop-shortcut.css`, `officer-unlock-list.css`, `rank-match-pick-and-result.css`, `rank-match-screen.css`, `rank-server-map.css`, `rift-invasion.css`
- **css/news/** — 시즌 달력·경기 결과창·뉴스/커뮤니티: `calendar-result-news.css`
- **css/shop/** — 상점(팩): `shop-packs.css`
- **css/tournament/** — 대회 입장 화면·조별리그 순위: `reduced-motion-and-group-standings.css`, `tournament-intro-v1.css`, `tournament-intro-v2.css`
- **css/responsive/** — ⚠ 태블릿·폰 반응형 덮어쓰기(앞쪽 규칙을 덮어쓰므로 위치 이동 금지): `phone-draft-modal-arena.css`, `phone-feature-overrides.css`, `phone-general.css`, `phone-small-screens.css`, `phone-topbar-nav-sheets.css`, `tablet-and-nav.css`
- **css/ui/** — 홈·스토리·마스코트·자동 진행·리그 선택 홀: `auto-play-overlay.css`, `hall-and-league-select.css`, `league-home.css`, `mascot-resize-handle.css`, `mascot.css`, `story-worldmap.css`

## 5. 예전 파일 → 새 파일

| 예전 | 새 위치 |
|---|---|
| `js/util.js` | `js/core/util.js` |
| `js/config.js` | `js/config/map-config.js`<br>`js/config/game-config.js`<br>`js/config/tactics-config.js`<br>`js/config/report-scout-config.js`<br>`js/config/battle-ai-config.js`<br>`js/config/league-news-config.js`<br>`js/config/brain-config.js`<br>`js/config/club-economy-config.js`<br>`js/config/ui-config.js`<br>`js/config/skill-use-config.js` |
| `js/config-mascot.js` | `js/config/mascot-config.js` |
| `js/tourintro.js` | `js/config/tournament-intro-config.js` |
| `js/sounds.js` | `js/core/sound-effects.js` |
| `js/fighter-kit.js` | `js/fighters/fighter-kit.js` |
| `js/fighters.js` | `js/fighters/roster-core-14.js` |
| `js/fighters2.js` | `js/fighters/roster-mage-guardian.js` |
| `js/fighters3.js` | `js/fighters/roster-assassin-hunter.js` |
| `js/sprites.js` | `js/fighters/sprites.js` |
| `js/draft.js` | `js/league/draft.js` |
| `js/analyst.js` | `js/league/analyst.js` |
| `js/tactics.js` | `js/league/tactics.js` |
| `js/stats.js` | `js/datacenter/match-stats.js` |
| `js/report.js` | `js/datacenter/season-report.js` |
| `js/mydata.js` | `js/datacenter/my-data.js` |
| `js/pros.js` | `js/club/pro-gamers.js` |
| `js/market.js` | `js/club/transfer-market.js` |
| `js/club.js` | `js/club/club-manager.js` |
| `js/feedback.js` | `js/league/ai-feedback.js` |
| `js/battle.js` | `js/battle/battle-engine.js` |
| `js/augment.js` | `js/duel/augments.js` |
| `js/ai.js` | `js/battle/ai-league.js` |
| `js/ai-duel.js` | `js/battle/ai-duel.js` |
| `js/league.js` | `js/league/league-schedule.js` |
| `js/news-data.js` | `js/news/news-data.js` |
| `js/news.js` | `js/news/news.js` |
| `js/scout.js` | `js/league/scout-offers.js` |
| `js/arena.js` | `js/battle/arena-renderer.js` |
| `js/duel-officer.js` | `js/duel/officer/officer-lines.js`<br>`js/duel/officer/officer-profile.js`<br>`js/duel/officer/officer-chat-base.js`<br>`js/duel/officer/officer-unlocks.js`<br>`js/duel/officer/officer-chat-replies-v2.js`<br>`js/duel/officer/officer-chat-context-v3.js` |
| `js/duel.js` | `js/duel/duel-arena.js` |
| `js/duel-chat.js` | `js/duel/duel-match-chat.js` |
| `js/home.js` | `js/ui/league-home-and-shop.js` |
| `js/datacenter.js` | `js/datacenter/data-center-screen.js` |
| `js/story.js` | `js/ui/story-worldmap.js` |
| `js/ui.js` | `js/ui/ui-core.js` |
| `js/proui.js` | `js/club/club-market-screens.js` |
| `js/facility.js` | `js/club/facility.js` |
| `js/mascot.js` | `js/ui/mascot.js` |
| `js/main.js` | `js/core/game-flow.js` |
| `js/trophies.js` | `js/ui/trophy-art.js` |
| `css/style.css` | `css/base/tokens-reset.css`<br>`css/base/background.css`<br>`css/base/components.css`<br>`css/league/league-tables.css`<br>`css/fighters/fighter-card.css`<br>`css/league/team-build.css`<br>`css/shop/shop-packs.css`<br>`css/base/modal.css`<br>`css/battle/match-arena.css`<br>`css/base/toast.css`<br>`css/base/keyframes.css`<br>`css/fighters/fighter-card-flip.css`<br>`css/battle/match-hud.css`<br>`css/league/tactics-screen.css`<br>`css/base/sound-control.css`<br>`css/fighters/fighter-codex-detail.css`<br>`css/league/draft-pickban.css`<br>`css/league/league-select-trophies.css`<br>`css/league/scout-offers.css`<br>`css/battle/command-panel-base.css`<br>`css/battle/analyst-popup.css`<br>`css/tournament/tournament-intro-v1.css`<br>`css/club/facility.css`<br>`css/ui/mascot.css`<br>`css/battle/analyst-popup-image.css`<br>`css/base/topbar-nav-polish.css`<br>`css/responsive/tablet-and-nav.css`<br>`css/responsive/phone-general.css`<br>`css/responsive/phone-draft-modal-arena.css`<br>`css/responsive/phone-small-screens.css`<br>`css/responsive/phone-feature-overrides.css`<br>`css/battle/command-panel.css`<br>`css/club/facility-people-frame.css`<br>`css/responsive/phone-topbar-nav-sheets.css`<br>`css/tournament/reduced-motion-and-group-standings.css`<br>`css/tournament/tournament-intro-v2.css`<br>`css/battle/command-panel-tidy.css` |
| `css/story.css` | `css/ui/story-worldmap.css` |
| `css/home.css` | `css/ui/league-home.css` |
| `css/hall.css` | `css/ui/hall-and-league-select.css` |
| `css/codex.css` | `css/fighters/fighter-codex.css` |
| `css/datacenter.css` | `css/datacenter/data-center.css` |
| `css/mydata.css` | `css/datacenter/my-data.css` |
| `css/news.css` | `css/news/calendar-result-news.css` |
| `css/tactics.css` | `css/league/tactics.css` |
| `css/draft.css` | `css/league/draft.css` |
| `css/report.css` | `css/datacenter/season-report.css` |
| `css/feedback.css` | `css/league/ai-feedback.css` |
| `css/pro.css` | `css/club/pro-common-tags-bars.css`<br>`css/club/pro-player-card-lineup.css`<br>`css/club/pro-detail-market-goals.css`<br>`css/club/pro-responsive.css`<br>`css/club/pro-card-flip-details.css` |
| `css/auto.css` | `css/ui/auto-play-overlay.css` |
| `css/mascot.css` | `css/ui/mascot-resize-handle.css` |
| `css/duel.css` | `css/duel/duel-shared-base.css`<br>`css/duel/rift-invasion.css`<br>`css/duel/hub-and-mode-cards.css`<br>`css/duel/face-off-board-and-officer-select.css`<br>`css/duel/augment-ui.css`<br>`css/duel/officer-unlock-list.css`<br>`css/duel/officer-photo-and-missions.css`<br>`css/duel/officer-profile-and-phone-chat.css`<br>`css/duel/rank-server-map.css`<br>`css/duel/officer-shop-shortcut.css`<br>`css/duel/rank-match-screen.css`<br>`css/duel/rank-match-pick-and-result.css`<br>`css/duel/hub-phone-landscape.css` |

## 6. 이번에 한 것 / 하지 않은 것

- 한 것: 폴더 분류 · 파일명 변경 · 큰 파일 분할(`config.js` → `config/` 10개 조각(마스코트·대회 소개 설정 포함 총 12개), `duel-officer.js` → `duel/officer/` 6개, `style.css`/`duel.css`/`pro.css` → 기능별 조각) · `index.html` 정리.
- 하지 않은 것: 코드 내용 수정은 없습니다(이동·분할만). 한 파일 안의 로직(`ui-core.js`, `battle-engine.js`, `roster-*.js` 등)은 하나의 묶음(IIFE)이라 안전하게 쪼갤 수 없어 그대로 두었습니다.
- 검증: 원본과 새 구조를 같은 조건으로 실행해 화면(DOM)·모든 전역 객체·`CONFIG` 전체(키 순서·함수 포함)가 동일한지, CSS 를 로드 순서대로 이어 붙인 결과가 바이트 단위로 같은지 확인했습니다.
