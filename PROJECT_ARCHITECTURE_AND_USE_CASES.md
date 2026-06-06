# AlarmClockSystem 專案架構與 Use Case

本文件依照目前工作區中的實際程式碼整理，說明系統架構、資料模型、API、主要流程、已完成項目與待處理問題。

最後更新：2026-06-06

## 1. 專案目標

AlarmClockSystem 是一個結合每日鬧鐘、遊戲挑戰與獎勵機制的喚醒系統。

目前使用者可以：

1. 註冊、登入並完成首次故事引導。
2. 建立及管理每日鬧鐘。
3. 在鬧鐘時間到達後進入響鈴與戰鬥頁。
4. 在 45 秒內開始遊戲，或因逾時進入貪睡流程。
5. 完成記憶卡與回聲迷宮挑戰。
6. 依每日最終結果更新 EXP、等級、連勝與隔天難度。

目前核心起床流程已建立，但仍需補強遊戲階段限制、錯過鬧鐘處理與完整整合測試。

## 2. 技術架構

| 層級 | 技術 | 用途 |
| --- | --- | --- |
| Frontend | React 19、TypeScript、Vite、React Router | 頁面、鬧鐘監控、遊戲互動與 API 呼叫 |
| Backend | Flask、Python | REST API、驗證、交易與商業規則 |
| Database | PostgreSQL 17 | 帳號、鬧鐘、事件、遊戲紀錄與每日結算 |
| Database Driver | psycopg2 | Backend 連線 PostgreSQL |
| Authentication | Signed Bearer token、React Context、localStorage | 驗證目前使用者與保存前端登入狀態 |
| Infrastructure | Docker Compose | 啟動 PostgreSQL |

系統與 PostgreSQL session 時區固定為：

```text
Asia/Taipei
```

整體資料流：

```mermaid
flowchart LR
    U[使用者] --> P[React Pages]
    P --> C[React Context / API Modules]
    C --> R[Flask Routes]
    R --> S[Services]
    S --> Repo[Repositories]
    Repo --> DB[(PostgreSQL)]
```

## 3. 目錄結構

```text
AlarmClockSystem/
├── backend/
│   ├── app.py                 # Flask app 與 Blueprint 註冊
│   ├── db.py                  # PostgreSQL connection 與時區設定
│   ├── factories/             # Service 建立工具
│   ├── models/                # Python data models
│   ├── repositories/          # SQL 與資料存取
│   ├── routes/                # HTTP endpoints 與 transaction 邊界
│   ├── services/              # 商業規則與驗證
│   ├── tests/                 # Backend 單元測試
│   └── utils/                 # 共用工具
├── database/
│   ├── schema.sql             # 全新資料庫的完整 authoritative schema
│   ├── seed.sql               # 七個鬧鐘音效與解鎖等級
│   ├── README.md              # 資料庫初始化說明
│   └── 001-006*.sql           # 舊資料庫 migration；全新資料庫不需執行
├── frontend/
│   └── src/
│       ├── api/               # Backend API 呼叫
│       ├── context/           # Auth、route guard 與 AlarmMonitor
│       ├── models/            # TypeScript API/domain types
│       └── pages/             # 頁面與遊戲
├── docker-compose.yml         # PostgreSQL 開發環境
└── README.md                  # 專案進度與啟動方式
```

## 4. Backend 分層責任

### 4.1 Routes

`backend/routes/` 負責：

- 讀取 URL 與 JSON body。
- 取得 Bearer token 對應的 current user。
- 透過 Service Factory 取得 service。
- 決定 HTTP status code。
- 呼叫共用 route helper 執行 transaction。
- 將 service 結果轉成 JSON response。

`backend/factories/service_factory.py` 統一建立 Service 及其 Repository
依賴。`backend/utils/route_helpers.py` 統一處理資料庫連線、
`commit()`、`rollback()`、例外日誌與 `close()`。

Repository 與 Service 不自行 commit，確保遊戲紀錄、鬧鐘事件與每日結算可以一起成功或一起失敗。

### 4.2 Services

| Service | 主要責任 |
| --- | --- |
| `AuthService` | 註冊驗證、密碼 hash、登入與建立 Profile |
| `TokenService` | 簽發及驗證 Bearer token |
| `ProfileService` | 取得 Profile、完成首次故事 |
| `AlarmService` | 管理每日鬧鐘並維持一位使用者只能有一個啟用鬧鐘 |
| `AlarmEventService` | 觸發鬧鐘、45 秒倒數、貪睡、重新響鈴與事件狀態 |
| `GameService` | 建立遊戲、產生內容、驗證提交、計算分數與傷害 |
| `RewardService` | 每日唯一結算、EXP、等級、連勝與隔天難度 |

### 4.3 Repositories

`backend/repositories/` 負責：

- 執行 SQL。
- 將資料庫 row 轉成 Python model。
- 使用 `FOR UPDATE` 與條件式 `UPDATE` 保護重要流程。
- 不處理 HTTP response 或自行 commit。

鬧鐘事件的 HP、失敗次數與下一個狀態由 Service 決定；Repository
只接收決定後的新值並執行原子更新。

### 4.4 Models

目前主要模型：

- `User`
- `UserProfile`
- `Alarm`
- `AlarmEvent`
- `DailyWakeResult`
- `GameRecord`
- `MemoryCardGame`
- `MazeGame`

`backend/serializers.py` 統一將上述 model 轉換為 API JSON，避免不同
Service 重複維護相同欄位。

## 5. Frontend 架構

### 5.1 Pages

| Route | Page | 用途 |
| --- | --- | --- |
| `/login` | `Login` | 登入 |
| `/register` | `Register` | 註冊 |
| `/story` | `StoryPage` | 首次故事引導 |
| `/dashboard` | `AlarmDashboard` | 每日鬧鐘管理 |
| `/profile` | `ProfilePage` | 顯示 Profile、EXP、等級、連勝與難度 |
| `/battle` | `MonsterBattle` | 響鈴、45 秒倒數、貪睡與開始遊戲 |
| `/game/memory` | `MemoryCardGame` | 記憶卡挑戰 |
| `/game/echo` | `EchoMazeGame` | 回聲迷宮挑戰 |
| `/result` | `BattleResult` | 顯示遊戲結果與每日結算 |

受保護頁面使用：

- `RequireAuth`
- `RequireStoryCompleted`

### 5.2 Context

`AuthContext` 管理：

- `user`
- `profile`
- `isAuthenticated`
- `login()`
- `register()`
- `logout()`
- `refreshProfile()`
- `completeStory()`

`AlarmMonitor` 在使用者已登入且完成故事後執行：

- 每 15 秒呼叫 `POST /api/alarm-events/due`。
- 頁面 focus、visibility 恢復或重新上線時再次檢查。
- 到期後保存 `current_alarm_event` 並導向 `/battle`。

### 5.3 localStorage

登入資料：

```text
auth_user
auth_profile
auth_token
```

跨頁遊戲資料：

```text
current_alarm_event
current_game_record
current_memory_cards
current_memory_config
memory_game_result
current_maze
current_maze_config
current_echo_hint
echo_game_result
daily_wake_reward
```

目前遊戲頁依賴 localStorage 傳遞流程資料；後端仍會驗證資源擁有者與重要遊戲結果。

## 6. Database 資料模型

```mermaid
erDiagram
    USERS ||--|| USER_PROFILES : has
    USERS ||--o{ ALARMS : creates
    USERS ||--o{ ALARM_EVENTS : owns
    USERS ||--o{ DAILY_WAKE_RESULTS : receives
    USERS ||--o{ GAME_RECORDS : plays
    ALARMS ||--o{ ALARM_EVENTS : triggers
    ALARM_EVENTS ||--o| DAILY_WAKE_RESULTS : settles
    ALARM_EVENTS ||--o{ GAME_RECORDS : contains
    GAME_RECORDS ||--o| MEMORY_CARD_GAMES : details
    GAME_RECORDS ||--o| MAZE_GAMES : details
```

### 6.1 users

保存帳號身份：

```text
id
username
email
password_hash
created_at
```

主要規則：

- `email` 唯一。
- `password_hash` 不回傳前端。

### 6.2 user_profiles

保存遊戲與獎勵進度：

```text
id
user_id
exp
level
streak_count
current_difficulty
has_seen_story
last_success_date
updated_at
```

主要規則：

- 每位 user 只有一筆 profile。
- 預設 `level = 1`。
- 預設 `current_difficulty = 3`。
- 等級限制為 `1-15`。
- 難度限制為 `1-5`。

### 6.3 alarms

目前鬧鐘為每日鬧鐘：

```text
id
user_id
alarm_time
label
is_active
created_at
```

主要規則：

- 使用者可以建立多筆鬧鐘。
- 每位使用者最多只能有一筆 `is_active = TRUE` 的鬧鐘。
- 資料庫使用 partial unique index 保護單一啟用鬧鐘規則。

### 6.4 alarm_events

代表某日實際觸發的一次起床事件：

```text
id
alarm_id
user_id
triggered_at
status
snooze_count
monster_hp
max_monster_hp
failed_attempts
wake_again_at
completed_at
ring_started_at
ring_deadline_at
trigger_date
```

狀態：

| Status | 說明 |
| --- | --- |
| `triggered` | 正在響鈴並等待使用者開始 |
| `in_game` | 使用者正在遊戲中 |
| `snoozed` | 倒數逾時，等待下次響鈴 |
| `completed` | 當天最終成功 |
| `failed` | 當天最終失敗 |

資料庫以 `(alarm_id, trigger_date)` unique index 防止同一鬧鐘同一天重複建立事件。

### 6.5 daily_wake_results

保存每日最終結算：

```text
id
user_id
alarm_event_id
result_date
is_success
exp_gained
level_before
level_after
streak_before
streak_after
difficulty_before
difficulty_after
created_at
```

主要規則：

- 每個 alarm event 最多一筆結算。
- 每位使用者每天最多一筆結算。
- 只有事件進入 `completed` 或 `failed` 才會結算。

### 6.6 game_records

保存每次遊戲共同結果：

```text
id
alarm_event_id
user_id
game_type
difficulty
score
attempts
is_success
damage
started_at
completed_at
```

目前支援：

- `memory_card`
- `echo`

同一 alarm event 同時間最多只能有一筆尚未完成的 game record。

### 6.7 memory_card_games 與 maze_games

- `memory_card_games.cards` 使用 JSONB 保存後端產生的卡片。
- `maze_games.grid` 使用 JSONB 保存後端產生的迷宮。
- 每筆 game record 最多對應一筆該類型遊戲詳細資料。

## 7. 核心起床流程

```mermaid
flowchart TD
    A[使用者設定每日鬧鐘] --> B[AlarmMonitor 檢查 due]
    B --> C[建立或取得今日 alarm_event]
    C --> D[/battle 響鈴 45 秒]
    D -->|時間內開始| E[in_game]
    D -->|倒數逾時| F[snooze_count + 1]
    F -->|未達 2 次| G[snoozed 10 分鐘]
    G --> D
    F -->|達 2 次| H[failed]
    E --> I[提交遊戲結果]
    I -->|遊戲失敗未達 2 次| D
    I -->|failed_attempts 達 2 次| H
    I -->|怪物 HP 歸零| J[completed]
    H --> K[每日失敗結算]
    J --> L[每日成功結算]
```

每日失敗條件：

```text
snooze_count >= 2 OR failed_attempts >= 2
```

兩種計數分開判斷，不會相加後決定失敗。

## 8. 主要 Use Cases

### UC-01 註冊與登入

註冊：

1. Frontend 提交 username、email 與 password。
2. Backend 驗證資料並建立 user 與 profile。
3. Route 在同一 transaction 中 commit 或 rollback。
4. Backend 回傳 user、profile 與 access token。
5. Frontend 保存登入狀態並導向故事頁。

登入：

1. Backend 驗證 email 與密碼。
2. Backend 簽發 access token。
3. Frontend 依 `has_seen_story` 前往 `/story` 或 `/dashboard`。

受保護 API 從 token 取得 current user，不信任 request body 中的 `user_id`。

### UC-02 管理每日鬧鐘

使用者可以：

- 建立鬧鐘。
- 取得自己的鬧鐘列表。
- 更新或刪除鬧鐘。
- 啟用或停用鬧鐘。

建立或啟用鬧鐘時，Service 先停用使用者其他鬧鐘；資料庫 partial unique index 再提供一致性保護。

### UC-03 自動觸發鬧鐘

1. `AlarmMonitor` 呼叫 `POST /api/alarm-events/due`。
2. Backend 使用 PostgreSQL 的目前時間判斷啟用鬧鐘是否到期。
3. 到期時建立今日 `alarm_event`，並設定 45 秒響鈴期限。
4. Frontend 導向 `/battle`。

目前 `/due` 只檢查最近 60 秒內到期的鬧鐘，因此頁面背景休眠超過一分鐘可能錯過觸發。

Dashboard 仍保留手動呼叫 `POST /api/alarm-events` 的測試入口。

### UC-04 響鈴、開始與貪睡

`/battle` 會：

- 使用 Web Audio API oscillator 播放基本響鈴。
- 每秒顯示剩餘時間。
- 每 5 秒同步後端事件狀態。

使用者在 45 秒內按下開始：

```text
triggered -> in_game
```

倒數逾時：

```text
snooze_count + 1
```

- 未達 2 次：`snoozed`，10 分鐘後重新響鈴。
- 達到 2 次：`failed`，執行每日失敗結算。

### UC-05 記憶卡挑戰

1. Frontend 呼叫 `POST /api/games/start`，指定 `memory_card`。
2. Backend 根據 Profile difficulty 產生卡片與時間限制。
3. Frontend 處理翻牌互動，記錄 moves、mistakes 與 combo。
4. Frontend 提交完成的 card IDs。
5. Backend 使用資料庫保存的卡片重新驗證結果。
6. Backend 計算分數、傷害並更新 alarm event。

Backend 驗證：

- 所有 pair card IDs 是否完成。
- 是否錯誤包含 trap card。
- moves、mistakes 與 combo 是否合理。
- 是否超過時間限制。
- 遊戲是否屬於目前登入使用者。
- game record 是否已提交。

目前傷害：

```text
5 + min(max_combo, 5)
```

因此記憶卡可能直接將預設 HP 10 歸零並結束事件。若需求是固定完成「記憶卡後再迷宮」，後端仍需加入遊戲階段欄位與順序限制。

### UC-06 回聲迷宮挑戰

1. Backend 使用隨機化 DFS 產生迷宮。
2. 迷宮 grid、起點與出口保存於 `maze_games`。
3. Frontend 使用 CSS Grid 顯示後端回傳的迷宮。
4. Frontend 即時阻止使用者越界或走入牆壁。
5. Frontend 記錄每次成功移動的方向。
6. 提交時送出完整 `move_path`、步數、時間與最終座標。

提交範例：

```json
{
  "game_record_id": 1,
  "moves": 4,
  "move_path": ["right", "right", "down", "left"],
  "time_used": 20,
  "reached_exit": true,
  "final_position": {
    "row": 2,
    "col": 2
  }
}
```

Backend 從資料庫迷宮起點逐步重播 `move_path`，並拒絕：

- 非法方向。
- 任何一步越界。
- 任何一步穿牆。
- `moves` 與 `move_path` 長度不同。
- 路徑計算出的終點與 `final_position` 不同。
- 超過合理步數或時間限制。

迷宮成功還必須同時符合：

- `reached_exit = true`
- 最終位置等於資料庫保存的出口

### UC-07 遊戲失敗

任一遊戲失敗：

```text
failed_attempts + 1
```

- 未達 2 次：事件回到 `triggered`，重新響鈴 45 秒。
- 達到 2 次：事件變成 `failed`，執行每日失敗結算。

目前重新開始後，前端會從記憶卡開始。尚未實作「迷宮失敗後只重試迷宮」的 stage 保存與限制。

### UC-08 每日結算與獎勵

事件進入 `completed` 或 `failed` 後，`RewardService` 執行每日結算。

成功：

- 增加 `1 EXP`。
- 依總 EXP 計算等級，最高 15 級。
- 根據 `last_success_date` 更新連勝。
- 根據連勝設定隔天難度。

失敗：

- 不增加 EXP。
- 連勝歸零。
- 根據目前難度提高隔天難度。

難度規則：

| 結果 | 隔天難度 |
| --- | ---: |
| 連勝達 7 次 | 1 |
| 連勝達 3 次 | 2 |
| 成功但未達 3 次 | 3 |
| 難度 1 或 2 失敗 | 3 |
| 難度 3 失敗 | 4 |
| 難度 4 或 5 失敗 | 5 |

`daily_wake_results` 與 unique constraints 防止同一天重複結算。

### UC-09 顯示結果

Result Page 顯示：

- 記憶卡與迷宮總分。
- 總傷害。
- 怪物剩餘 HP。
- 成功或失敗。
- EXP、等級、連勝與隔天難度變化。

目前結果頁尚未呼叫 `refreshProfile()`，因此全域 Profile 可能要重新整理後才顯示最新結算。

## 9. API 對照

| 功能 | Method | 路徑 |
| --- | --- | --- |
| 註冊 | POST | `/api/auth/register` |
| 登入 | POST | `/api/auth/login` |
| 驗證目前 session | GET | `/api/auth/me` |
| 取得 Profile | GET | `/api/users/profile` |
| 編輯 Profile 顯示名稱 | PATCH | `/api/users/profile` |
| 完成故事 | PATCH | `/api/users/profile/story` |
| 建立鬧鐘 | POST | `/api/alarms` |
| 取得鬧鐘列表 | GET | `/api/alarms` |
| 取得鬧鐘 | GET | `/api/alarms/:alarmId` |
| 更新鬧鐘 | PUT | `/api/alarms/:alarmId` |
| 刪除鬧鐘 | DELETE | `/api/alarms/:alarmId` |
| 啟用鬧鐘 | PATCH | `/api/alarms/:alarmId/activate` |
| 停用鬧鐘 | PATCH | `/api/alarms/:alarmId/deactivate` |
| 手動觸發事件 | POST | `/api/alarm-events` |
| 檢查到期鬧鐘 | POST | `/api/alarm-events/due` |
| 取得事件狀態 | GET | `/api/alarm-events/:eventId/status` |
| 開始事件 | POST | `/api/alarm-events/:eventId/start` |
| 記錄響鈴逾時 | POST | `/api/alarm-events/:eventId/timeout` |
| 貪睡後重新響鈴 | POST | `/api/alarm-events/:eventId/wake` |
| 開始遊戲 | POST | `/api/games/start` |
| 提交遊戲 | POST | `/api/games/submit` |

除註冊、登入與 health check 外，主要 API 都需要 Bearer token。

## 10. Transaction 與一致性

目前已採用：

- Service Factory 統一建立所有 Service 與 Repository 依賴。
- 共用 route helper 統一 commit、rollback、例外日誌與連線關閉。
- Repository 不自行 commit。
- 共用 serializer 統一 API model 輸出。
- 註冊時 user 與 profile 使用同一 transaction。
- 遊戲提交時 game record、alarm event 與 daily result 使用同一 transaction。
- 重要 alarm event 與 profile 更新使用 row lock。
- Unique index 防止同日重複事件、重複每日結算與同時開啟多筆遊戲。
- HP、失敗次數與事件狀態等商業決策位於 Service，Repository 只負責原子更新。

仍需補充 concurrency integration tests，確認實際 PostgreSQL 下的競爭條件。

## 11. 目前已完成

- Auth、Bearer token 與 route guards。
- 每日鬧鐘 CRUD 與單一啟用鬧鐘限制。
- `AlarmMonitor` 自動檢查到期鬧鐘。
- 45 秒響鈴、10 分鐘貪睡與兩次失敗限制。
- 記憶卡與回聲迷宮。
- 迷宮完整移動路徑逐步驗證。
- 遊戲紀錄與事件 transaction。
- Service Factory、transaction helper 與共用 serializer。
- Alarm event 狀態商業規則由 Service 管理。
- 每日唯一結算。
- EXP、等級、連勝與隔天難度。
- Profile 與結果頁顯示進度。
- 全新資料庫 schema 整合。
- PostgreSQL session 時區固定為 `Asia/Taipei`。

## 12. 待處理與已知限制

### 優先處理

1. 定義並強制遊戲順序：
   - 是否必須固定完成記憶卡再完成迷宮。
   - 防止記憶卡直接將 HP 歸零而跳過迷宮。
   - 決定迷宮失敗後重試迷宮或重新從記憶卡開始。
   - 若要強制順序，需新增後端 `current_stage` 或等價狀態。
2. 修正 `/due` 只檢查最近 60 秒造成的錯過鬧鐘問題。
3. 使用全新 PostgreSQL volume 驗證最新版 `schema.sql`。
4. 建立完整起床流程與 concurrency integration tests。
5. 每日結算後呼叫 `refreshProfile()`，並清理舊的遊戲 localStorage。

### 後續功能

- 音效資料表、API、選擇功能與等級解鎖。
- 使用實際音訊檔取代基本 oscillator。
- PWA、通知與背景執行能力。
- C 音效核心與 WebAssembly 整合。

### Web 平台限制

- 目前不是完整 PWA。
- 網頁必須保持開啟，`AlarmMonitor` 才能執行。
- 瀏覽器可能限制背景 timer。
- 瀏覽器可能在使用者尚未互動時封鎖自動播放聲音。

## 13. 驗證狀態

目前已通過：

- Backend RewardService 單元測試。
- Backend 迷宮路徑驗證單元測試。
- Frontend production build。
- Frontend lint。
- `docker compose config`。
- `git diff --check`。

尚未完成：

- 實際全新 PostgreSQL schema 驗證。
- 完整 API integration tests。
- 完整前後端 end-to-end 測試。
- concurrency tests。
