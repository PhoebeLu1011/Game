# AlarmClockSystem

AlarmClockSystem 是一個結合鬧鐘、小遊戲與每日獎勵機制的網頁起床系統。  
使用者設定鬧鐘後，系統會在指定時間觸發戰鬥流程，使用者需要完成記憶卡與回聲迷宮等小遊戲，才能成功結束鬧鐘並獲得每日獎勵。

---

## Features

- 使用者註冊、登入與 session 驗證
- 每位使用者可管理自己的鬧鐘
- 同一時間每位使用者只能啟用一個鬧鐘
- 鬧鐘觸發後進入 Monster Battle 流程
- 小遊戲包含：
  - Memory Card Game
  - Echo Maze Game
- 根據遊戲結果計算傷害、分數與每日獎勵
- 使用者 Profile 包含 EXP、等級、連勝與難度
- 鬧鐘音效可依等級解鎖

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router |
| Backend | Flask, Python, psycopg2 |
| Database | PostgreSQL 17 |
| Auth | Bearer Token |
| Game Audio | C / WebAssembly |

---
## ERD


```mermaid
erDiagram
    USERS ||--|| USER_PROFILES : has
    USERS ||--o{ ALARMS : creates
    USERS ||--o{ ALARM_EVENTS : owns
    USERS ||--o{ GAME_RECORDS : plays
    USERS ||--o{ DAILY_WAKE_RESULTS : receives

    ALARM_SOUNDS ||--o{ ALARMS : selected_by
    ALARM_SOUNDS ||--o{ ALARM_EVENTS : snapshotted_by

    ALARMS ||--o{ ALARM_EVENTS : triggers
    ALARM_EVENTS ||--o{ GAME_RECORDS : contains
    ALARM_EVENTS ||--o| DAILY_WAKE_RESULTS : settles

    GAME_RECORDS ||--o| MEMORY_CARD_GAMES : has_details
    GAME_RECORDS ||--o| MAZE_GAMES : has_details

    USERS {
        int id PK
        varchar username
        varchar email UK
        text password_hash
        timestamp created_at
    }

    USER_PROFILES {
        int id PK
        int user_id FK,UK
        int exp
        int level
        int streak_count
        int current_difficulty
        boolean has_seen_story
        date last_success_date
        timestamp updated_at
    }

    ALARM_SOUNDS {
        int id PK
        varchar name
        varchar file_name UK
        int unlock_level UK
        boolean is_active
        timestamp created_at
    }

    ALARMS {
        int id PK
        int user_id FK
        int alarm_sound_id FK
        time alarm_time
        varchar label
        boolean is_active
        timestamp created_at
    }

    ALARM_EVENTS {
        int id PK
        int alarm_id FK
        int user_id FK
        int alarm_sound_id FK
        timestamp triggered_at
        varchar status
        int snooze_count
        int monster_hp
        int max_monster_hp
        int failed_attempts
        timestamp wake_again_at
        timestamp completed_at
        timestamp ring_started_at
        timestamp ring_deadline_at
        date trigger_date
    }

    GAME_RECORDS {
        int id PK
        int alarm_event_id FK
        int user_id FK
        varchar game_type
        int difficulty
        int score
        int attempts
        boolean is_success
        int damage
        timestamp started_at
        timestamp completed_at
    }

    MEMORY_CARD_GAMES {
        int id PK
        int game_record_id FK,UK
        int difficulty
        int rows
        int cols
        int pair_count
        int trap_count
        int time_limit
        jsonb cards
        timestamp created_at
    }

    MAZE_GAMES {
        int id PK
        int game_record_id FK,UK
        varchar maze_type
        int difficulty
        int rows
        int cols
        int start_row
        int start_col
        int exit_row
        int exit_col
        jsonb grid
        boolean echo_enabled
        int visible_radius
        int time_limit
        timestamp created_at
    }

    DAILY_WAKE_RESULTS {
        int id PK
        int user_id FK
        int alarm_event_id FK,UK
        date result_date
        boolean is_success
        int exp_gained
        int level_before
        int level_after
        int streak_before
        int streak_after
        int difficulty_before
        int difficulty_after
        timestamp created_at
    }
```


## System Architecture

本系統採用前後端分離架構。

```text
Frontend
  ├── Pages
  ├── Context
  ├── API Client
  └── Game UI / WebAssembly Audio

Backend
  ├── Routes
  ├── Services
  ├── Domain Models / Policies / Game Engines
  └── Repositories

Database
  └── PostgreSQL


## 執行方式

建立全新 PostgreSQL：

```bash
docker compose up -d
```

在 Backend 內建立 .env：

```bash
DATABASE_URL=postgresql://postgres:password@127.0.0.1:5432/wakeup_quest
SECRET_KEY=[The Key]
```

啟動 Backend：

```bash
# Mac
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py

# Windows
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

啟動 Frontend：

```bash
cd frontend
npm install
npm run dev
```

Frontend API 預設連到 `http://127.0.0.1:5000/api`。如需變更，可在 Frontend 環境設定：

```bash
VITE_API_BASE_URL=http://127.0.0.1:5000/api
```

執行驗證：

```bash
cd backend
./venv/bin/python -m unittest discover -s tests -v

cd ../frontend
npm run build
npm run lint
```
