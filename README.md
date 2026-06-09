# AlarmClockSystem 檔案導覽

AlarmClockSystem 是結合每日鬧鐘、記憶卡、回聲迷宮與每日獎勵結算的網頁起床系統。



## 根目錄

| 檔案 | 用途 |
| --- | --- |
| `README.md` | 本檔案，提供整個 Repository 的檔案導覽。 |
| `PROJECT_ARCHITECTURE_AND_USE_CASES.md` | 說明系統分層、資料模型、API、核心流程、Use Cases 與待處理問題。 |
| `use_case_and_uml.md` | 額外的 Use Case 與 UML 設計文件。 |
| `docker-compose.yml` | 啟動 PostgreSQL 17，設定 `Asia/Taipei` 時區並在全新 volume 執行 schema 與 seed。 |
| `package-lock.json` | 根目錄 npm lockfile；目前主要前端依賴由 `frontend/package-lock.json` 管理。 |

## Backend

Backend 使用 Flask、Python 與 psycopg2，採用 Route、Service、Repository 分層。

### Backend 入口與共用模組

| 檔案 | 用途 |
| --- | --- |
| `backend/app.py` | 建立 Flask app、設定 CORS、註冊所有 Blueprint，並提供 health check。 |
| `backend/db.py` | 讀取 `DATABASE_URL`、建立 PostgreSQL connection，並固定 session 時區為 `Asia/Taipei`。 |
| `backend/requirements.txt` | Backend Python 套件版本清單。 |
| `backend/serializers.py` | 統一將 User、Profile、Alarm、AlarmEvent、GameRecord 與 DailyWakeResult 轉成 API JSON。 |
| `backend/factories/service_factory.py` | 統一建立各 Service 及其 Repository 依賴，讓 Routes 不直接組裝 Repository。 |
| `backend/utils/route_helpers.py` | 統一管理 Route 的 connection、commit、rollback、例外日誌與 close。 |
| `backend/utils/service_results.py` | 定義結構化錯誤代碼、失敗結果格式與 HTTP status mapping。 |
| `backend/utils/alarm_rules.py` | 集中定義 45 秒響鈴、10 分鐘貪睡及失敗次數限制。 |
| `backend/utils/weekday_utils.py` | 驗證星期值的舊版工具；每日鬧鐘流程目前未使用。 |

### Backend Models

Models 使用 dataclass 表示資料庫資料，不負責 SQL 或商業規則。

| 檔案 | 用途 |
| --- | --- |
| `backend/models/user.py` | 使用者帳號資料：username、email、password hash。 |
| `backend/models/user_profile.py` | 使用者遊戲進度：EXP、等級、連勝、難度與故事狀態。 |
| `backend/models/alarm.py` | 每日鬧鐘設定。 |
| `backend/models/alarm_sound.py` | 鬧鐘音效檔名、解鎖等級與啟用狀態。 |
| `backend/models/alarm_event.py` | 某日鬧鐘觸發後的響鈴、貪睡、戰鬥與最終狀態。 |
| `backend/models/daily_wake_result.py` | 每日唯一結算結果與結算前後的獎勵狀態。 |
| `backend/models/game_record.py` | 每次小遊戲共用的分數、傷害與成功結果。 |
| `backend/models/memory_card_game.py` | 記憶卡遊戲設定與後端保存的卡片內容。 |
| `backend/models/maze_game.py` | 迷宮設定、起點、出口與後端保存的 grid。 |

### Backend Repositories

Repositories 只負責 SQL、row mapping 與必要的條件式原子更新，不自行 commit。

| 檔案 | 用途 |
| --- | --- |
| `backend/repositories/user_repository.py` | 建立、查詢使用者及更新 username。 |
| `backend/repositories/user_profile_repository.py` | 建立、查詢、鎖定與更新遊戲進度 Profile。 |
| `backend/repositories/alarm_repository.py` | 鬧鐘 CRUD、啟用狀態與到期鬧鐘查詢。 |
| `backend/repositories/alarm_sound_repository.py` | 查詢啟用中的鬧鐘音效、指定音效與預設音效。 |
| `backend/repositories/alarm_event_repository.py` | 建立與鎖定每日事件，原子更新響鈴、貪睡、HP、失敗次數及狀態。 |
| `backend/repositories/daily_wake_result_repository.py` | 查詢與建立每日唯一結算紀錄。 |
| `backend/repositories/game_record_repository.py` | 建立、查詢與完成小遊戲紀錄。 |
| `backend/repositories/memory_card_game_repository.py` | 保存及讀取記憶卡遊戲設定與卡片 JSON。 |
| `backend/repositories/maze_game_repository.py` | 保存及讀取迷宮設定與 grid JSON。 |

### Backend Services

Services 負責輸入驗證、資源擁有權與商業規則。

| 檔案 | 用途 |
| --- | --- |
| `backend/services/auth_service.py` | 註冊、登入、密碼驗證、建立 Profile 與取得目前 session。 |
| `backend/services/token_service.py` | 建立及驗證七天有效的 signed bearer token。 |
| `backend/services/profile_service.py` | 取得 Profile、完成故事及編輯 username；不允許修改系統進度。 |
| `backend/services/alarm_service.py` | 驗證鬧鐘資料並維持每位使用者只有一個啟用鬧鐘。 |
| `backend/services/alarm_sound_service.py` | 列出音效解鎖狀態，並驗證使用者能否讀取指定音訊。 |
| `backend/services/alarm_event_service.py` | 觸發事件、開始遊戲、45 秒倒數、貪睡、重新響鈴與逾時狀態判定。 |
| `backend/services/game_service.py` | 協調遊戲開始、提交、資料更新、HP 狀態與每日結算。 |
| `backend/services/memory_card_game_engine.py` | 產生、驗證及計算記憶卡遊戲分數與傷害，不直接存取資料庫。 |
| `backend/services/maze_game_engine.py` | 產生迷宮、驗證完整移動路徑並計算分數與傷害，不直接存取資料庫。 |
| `backend/services/reward_service.py` | 執行每日唯一結算，更新 EXP、等級、連勝與隔天難度。 |

### Backend Routes

Routes 處理 HTTP request、token、status code，並透過 Service Factory 與 Route Helper 執行功能。

| 檔案 | 用途 |
| --- | --- |
| `backend/routes/auth_routes.py` | `/api/auth/register`、`/login`、`/me`。 |
| `backend/routes/profile_routes.py` | 取得 Profile、完成故事與編輯 Profile。 |
| `backend/routes/alarm_routes.py` | 鬧鐘 CRUD、啟用與停用。 |
| `backend/routes/alarm_sound_routes.py` | 列出音效與提供需要登入及等級驗證的音訊檔案。 |
| `backend/routes/alarm_event_routes.py` | 手動／到期觸發事件、狀態同步、開始、逾時與重新響鈴。 |
| `backend/routes/game_routes.py` | 開始及提交記憶卡或迷宮遊戲。 |

### Backend Tests

| 檔案 | 用途 |
| --- | --- |
| `backend/tests/test_reward_service.py` | 測試等級門檻與成功／失敗後的難度規則。 |
| `backend/tests/test_maze_path_validation.py` | 測試迷宮路徑合法、越界、穿牆、非法方向與最終座標驗證。 |
| `backend/tests/test_memory_card_game_engine.py` | 測試記憶卡產生數量與完成條件。 |
| `backend/tests/test_profile_service.py` | 測試編輯 Profile 只修改 username 並拒絕非法輸入。 |
| `backend/tests/test_alarm_event_rules.py` | 測試響鈴逾時、貪睡、HP 與遊戲失敗後的事件狀態。 |
| `backend/tests/test_alarm_sound_service.py` | 測試音效列表的解鎖狀態與鎖定音訊存取。 |
| `backend/tests/test_alarm_service.py` | 測試預設音效選擇及禁止設定未解鎖音效。 |
| `backend/tests/test_route_helpers.py` | 測試共用 Route Helper 的 commit、rollback 與 close。 |

## Database

| 檔案 | 用途 |
| --- | --- |
| `database/schema.sql` | 全新資料庫的 authoritative schema，包含所有 tables、constraints 與 indexes。 |
| `database/seed.sql` | 註冊七個鬧鐘音效及其解鎖等級。 |
| `database/README.md` | 說明全新資料庫只需執行 `schema.sql` 與 `seed.sql`。 |
| `database/001_minimum_user_schema_for_demo.sql` | 舊版最小使用者 demo schema，僅供歷史參考。 |
| `database/002_alarm_game_schema.sql` | 舊版鬧鐘與遊戲 schema migration。 |
| `database/003_alarm_ringing_flow.sql` | 舊版響鈴、貪睡與每日事件 migration。 |
| `database/004_daily_alarm_rewards.sql` | 舊版每日鬧鐘簡化與獎勵結算 migration。 |
| `database/005_taipei_timezone.sql` | 舊資料庫設定 `Asia/Taipei` 的 optional migration。 |
| `database/006_alarm_sounds.sql` | 為既有資料庫新增音效表，並替舊鬧鐘補上 Lv.1 預設音效。 |

全新資料庫不可在 `schema.sql` 後再次執行 `001-005`，否則可能重複修改結構。

## Frontend

Frontend 使用 React 19、TypeScript、Vite 與 React Router。

### Frontend 設定與入口

| 檔案 | 用途 |
| --- | --- |
| `frontend/package.json` | Frontend dependencies 與 dev、build、lint、preview scripts。 |
| `frontend/package-lock.json` | 鎖定 Frontend npm dependency 版本。 |
| `frontend/vite.config.ts` | Vite 與 React plugin 設定。 |
| `frontend/eslint.config.js` | ESLint 規則。 |
| `frontend/tsconfig.json` | TypeScript 專案 references。 |
| `frontend/tsconfig.app.json` | Browser React 程式的 TypeScript 設定。 |
| `frontend/tsconfig.node.json` | Vite 等 Node 設定檔的 TypeScript 設定。 |
| `frontend/index.html` | Vite HTML 入口。 |
| `frontend/README.md` | Vite 建立時產生的 Frontend 說明，目前仍是模板內容。 |
| `frontend/src/main.tsx` | 掛載 React app 與 `AuthProvider`。 |
| `frontend/src/App.tsx` | 定義 Router、route guards、頁面路徑與全域 `AlarmMonitor`。 |
| `frontend/src/App.css` | App 元件共用樣式。 |
| `frontend/src/index.css` | 全域色彩、排版與 UI 樣式。 |

### Frontend API

| 檔案 | 用途 |
| --- | --- |
| `frontend/src/api/apiClient.ts` | 共用 fetch helper，自動加入 API base URL 與 bearer token。 |
| `frontend/src/api/config.ts` | 舊的 API base URL 設定；目前與 `apiClient.ts` 重複，主要 API 未直接使用。 |
| `frontend/src/api/authApi.ts` | 註冊、登入與驗證目前 session。 |
| `frontend/src/api/profileApi.ts` | 取得 Profile、完成故事與編輯 Profile。 |
| `frontend/src/api/alarmApi.ts` | 鬧鐘 CRUD、事件觸發、狀態同步、開始、逾時與重新響鈴。 |
| `frontend/src/api/gameApi.ts` | 開始遊戲並提交記憶卡或迷宮結果。 |

### Frontend Context

| 檔案 | 用途 |
| --- | --- |
| `frontend/src/context/AuthContext.tsx` | 管理 user、profile、token、登入、註冊、登出與 Profile 更新。 |
| `frontend/src/context/AlarmMonitor.tsx` | 每 15 秒及頁面恢復時檢查到期鬧鐘，並導向戰鬥頁。 |
| `frontend/src/context/RequireAuth.tsx` | 阻止未登入使用者進入受保護頁面。 |
| `frontend/src/context/RequireStoryCompleted.tsx` | 要求使用者登入且完成首次故事。 |

### Frontend Utilities

| 檔案 | 用途 |
| --- | --- |
| `frontend/src/utils/gameStorage.ts` | 集中讀寫與清除目前鬧鐘事件、遊戲進度及每日結算的 localStorage。 |

### Frontend Models

| 檔案 | 用途 |
| --- | --- |
| `frontend/src/models/README.md` | 說明 TypeScript models 的分類與頁面使用方式。 |
| `frontend/src/models/index.ts` | 集中 re-export 所有共用型別。 |
| `frontend/src/models/api.ts` | 通用成功與失敗 API response 型別。 |
| `frontend/src/models/user.ts` | User、註冊、登入與 session response 型別。 |
| `frontend/src/models/userProfile.ts` | Profile、故事完成與編輯 Profile 型別。 |
| `frontend/src/models/session.ts` | 前端 Auth state 與 UserSession 型別。 |
| `frontend/src/models/level.ts` | 等級 `1-15` 與最大等級常數。 |
| `frontend/src/models/alarm.ts` | 鬧鐘資料、表單、payload 與 response 型別。 |
| `frontend/src/models/alarmEvent.ts` | 響鈴事件、每日結算與事件 API 型別。 |
| `frontend/src/models/gameRecord.ts` | GameRecord、迷宮設定及遊戲 API response 型別。 |
| `frontend/src/models/gameState.ts` | 前端遊戲畫面 state 與結果摘要型別。 |
| `frontend/src/models/memoryCard.ts` | 記憶卡、卡片狀態與難度設定型別。 |
| `frontend/src/models/alarmSound.ts` | 音效 metadata、解鎖等級、目前解鎖狀態與列表 API 型別。 |

### Frontend Pages

| 檔案 | 用途 |
| --- | --- |
| `frontend/src/pages/Auth/Login.tsx` | 登入表單與登入後導向。 |
| `frontend/src/pages/Auth/Register.tsx` | 註冊表單、確認密碼與註冊後導向。 |
| `frontend/src/pages/Auth/StoryPage.tsx` | 首次故事引導與完成故事流程。 |
| `frontend/src/pages/Dashboard/AlarmDashboard.tsx` | 顯示、新增、啟用、停用、刪除及手動觸發鬧鐘。 |
| `frontend/src/pages/Battle/MonsterBattle.tsx` | 響鈴、45 秒倒數、貪睡同步與開始記憶卡遊戲。 |
| `frontend/src/pages/Games/MemoryCardGame.tsx` | 記憶卡互動、配對統計與提交結果。 |
| `frontend/src/pages/Games/EchoMazeGame.tsx` | 顯示後端迷宮、聲納互動、記錄完整移動路徑並提交結果。 |
| `frontend/src/pages/Profile/ProfilePage.tsx` | 顯示帳號、EXP、等級、連勝、難度與故事狀態。 |
| `frontend/src/pages/Results/BattleResult.tsx` | 顯示遊戲總分、傷害、HP 與每日獎勵結算。 |

### Frontend Components 與 Assets

| 檔案 | 用途 |
| --- | --- |
| `frontend/src/conponents/HPBar.tsx` | HP bar 元件；資料夾名稱目前拼成 `conponents`，且主要頁面尚未使用。 |
| `frontend/src/assets/hero.png` | 專案角色圖片資源。 |
| `frontend/src/assets/react.svg` | Vite template React logo，目前屬模板資源。 |
| `frontend/src/assets/vite.svg` | Vite template logo，目前屬模板資源。 |
| `frontend/public/favicon.svg` | 瀏覽器 favicon。 |
| `frontend/public/icons.svg` | 公開 SVG icon 資源。 |

## 執行方式

建立全新 PostgreSQL：

```bash
docker compose up -d
```

建立.env：

```bash
# 資料庫連線 (這行你之前測過，路徑是對的)
DATABASE_URL=postgresql://postgres:password@127.0.0.1:5432/alarm_db

# Flask 基本設定
FLASK_APP=app.py
FLASK_DEBUG=1
FLASK_ENV=development

# 密鑰 (非常重要！組長的 auth_service 絕對需要這個來產生登入 Token)
# 你可以隨便打一串亂碼，但必須存在
SECRET_KEY=g_defense_secret_key_2026
JWT_SECRET_KEY=g_defense_jwt_secret_0509

# 如果組長有用到 CORS 限制，有些時候需要補上這個
FRONTEND_URL=http://localhost:5173
```

啟動 Backend：

```bash
cd backend
source venv/bin/activate
python app.py
```

啟動 Frontend：

```bash
cd frontend
npm install
npm run dev
```

執行驗證：

```bash
cd backend
./venv/bin/python -m unittest discover -s tests -v

cd ../frontend
npm run build
npm run lint
```
