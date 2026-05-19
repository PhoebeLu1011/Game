# Wake-up Quest：睡意怪獸大作戰  
## Use Case 與 UML 設計文件

---

## 1. 系統主軸

本系統將日常生活中的「起床」轉換成一個遊戲化挑戰流程。使用者設定鬧鐘後，系統會在指定時間觸發鬧鐘，並導向小遊戲挑戰畫面。使用者必須完成記憶翻牌或回聲迷宮等挑戰，才能攻擊睡意怪獸。當怪獸血量歸零後，系統才會停止鬧鐘，並根據使用者的表現更新經驗值、連勝次數、難度與鬧鐘音效解鎖狀態。

核心流程如下：

```txt
使用者設定鬧鐘
→ 鬧鐘觸發
→ 進入小遊戲挑戰
→ 完成挑戰攻擊睡意怪獸
→ 成功停止鬧鐘
→ 更新經驗值、連勝、難度、音效解鎖
```

---

## 2. Actors

| Actor | 說明 |
|---|---|
| User 使用者 | 註冊、登入、設定鬧鐘、完成遊戲、查看個人資料 |
| System 系統 | 檢查時間、觸發鬧鐘、播放音效、更新獎勵與難度 |
| Database 資料庫 | 儲存使用者、鬧鐘、遊戲紀錄、個人進度與音效資料 |

---

## 3. Use Case 整理

### 3.1 帳號管理

| Use Case | 說明 |
|---|---|
| Register 註冊 | 使用者建立帳號 |
| Login 登入 | 使用者登入系統 |
| Logout 登出 | 使用者登出系統 |
| View Profile 查看個人資料 | 查看等級、經驗值、連勝次數、已解鎖音效 |

---

### 3.2 鬧鐘管理

| Use Case | 說明 |
|---|---|
| Create Alarm 新增鬧鐘 | 使用者設定鬧鐘時間 |
| Edit Alarm 編輯鬧鐘 | 修改鬧鐘時間、名稱、音效 |
| Delete Alarm 刪除鬧鐘 | 刪除不需要的鬧鐘 |
| Enable / Disable Alarm 啟用 / 停用鬧鐘 | 控制鬧鐘是否啟動 |
| Select Alarm Sound 選擇鬧鐘音效 | 選擇已解鎖的鬧鐘音效 |

---

### 3.3 鬧鐘觸發與戰鬥

| Use Case | 說明 |
|---|---|
| Trigger Alarm 觸發鬧鐘 | 時間到時系統播放鬧鐘並跳轉挑戰畫面 |
| Start Wake-up Battle 開始起床戰鬥 | 顯示睡意怪獸與血量 |
| Play Challenge Game 進行挑戰遊戲 | 玩家完成記憶翻牌或回聲迷宮 |
| Attack Monster 攻擊怪獸 | 挑戰成功後扣除怪獸血量 |
| Stop Alarm 停止鬧鐘 | 怪獸血量歸零後停止鬧鐘 |
| Snooze / Restart Alarm 再次觸發鬧鐘 | 若未成功，10 分鐘後再次觸發 |

---

### 3.4 小遊戲挑戰

| Use Case | 說明 |
|---|---|
| Play Memory Card Game 記憶翻牌 | 玩家配對卡牌 |
| Play Echo Maze Game 回聲迷宮 | 玩家在迷宮中找到出口 |
| Submit Game Result 送出遊戲結果 | 系統記錄成功 / 失敗、分數、嘗試次數 |

---

### 3.5 獎勵與難度系統

| Use Case | 說明 |
|---|---|
| Update Experience 更新經驗值 | 每天成功起床後增加經驗值 |
| Update Level 更新等級 | 經驗值達標後升級 |
| Unlock Alarm Sound 解鎖鬧鐘音效 | 等級提升後解鎖新音效 |
| Update Streak 更新連勝 | 成功起床後增加連勝 |
| Adjust Difficulty 調整難度 | 根據連勝或失敗紀錄調整隔天難度 |

---

## 4. Use Case Diagram

> 若 Mermaid 不支援 `usecaseDiagram`，可以改用下一節的 flowchart 版本。

```mermaid
usecaseDiagram
actor User as U

rectangle "Wake-up Quest System" {
  U --> (Register)
  U --> (Login)
  U --> (Logout)
  U --> (View Profile)

  U --> (Create Alarm)
  U --> (Edit Alarm)
  U --> (Delete Alarm)
  U --> (Enable / Disable Alarm)
  U --> (Select Alarm Sound)

  U --> (Play Challenge Game)
  U --> (Play Memory Card Game)
  U --> (Play Echo Maze Game)

  (Play Challenge Game) <|-- (Play Memory Card Game)
  (Play Challenge Game) <|-- (Play Echo Maze Game)

  (Create Alarm) --> (Save Alarm Data)
  (Select Alarm Sound) --> (Check Unlocked Sounds)

  (Trigger Alarm) --> (Start Wake-up Battle)
  (Start Wake-up Battle) --> (Play Challenge Game)
  (Play Challenge Game) --> (Submit Game Result)
  (Submit Game Result) --> (Attack Monster)
  (Attack Monster) --> (Stop Alarm)
  (Submit Game Result) --> (Update Experience)
  (Submit Game Result) --> (Update Streak)
  (Submit Game Result) --> (Adjust Difficulty)
  (Update Experience) --> (Unlock Alarm Sound)

  (Trigger Alarm) --> (Snooze / Restart Alarm)
}
```

---

## 5. Use Case Flowchart 版本

```mermaid
flowchart LR
    U[User 使用者]

    subgraph Auth[帳號管理]
        UC1[註冊 Register]
        UC2[登入 Login]
        UC3[登出 Logout]
        UC4[查看個人資料 View Profile]
    end

    subgraph Alarm[鬧鐘管理]
        UC5[新增鬧鐘 Create Alarm]
        UC6[編輯鬧鐘 Edit Alarm]
        UC7[刪除鬧鐘 Delete Alarm]
        UC8[啟用 / 停用鬧鐘]
        UC9[選擇鬧鐘音效]
    end

    subgraph Battle[起床戰鬥流程]
        UC10[觸發鬧鐘 Trigger Alarm]
        UC11[開始起床戰鬥]
        UC12[進行挑戰遊戲]
        UC13[攻擊睡意怪獸]
        UC14[停止鬧鐘]
        UC15[再次觸發 / Snooze]
    end

    subgraph Game[小遊戲挑戰]
        UC16[記憶翻牌]
        UC17[回聲迷宮]
        UC18[送出遊戲結果]
    end

    subgraph Reward[獎勵與難度]
        UC19[更新經驗值]
        UC20[更新等級]
        UC21[解鎖鬧鐘音效]
        UC22[更新連勝]
        UC23[調整難度]
    end

    U --> UC1
    U --> UC2
    U --> UC3
    U --> UC4
    U --> UC5
    U --> UC6
    U --> UC7
    U --> UC8
    U --> UC9
    U --> UC12

    UC10 --> UC11
    UC11 --> UC12
    UC12 --> UC16
    UC12 --> UC17
    UC16 --> UC18
    UC17 --> UC18
    UC18 --> UC13
    UC13 --> UC14
    UC13 --> UC15
    UC18 --> UC19
    UC19 --> UC20
    UC20 --> UC21
    UC18 --> UC22
    UC22 --> UC23
```

---

## 6. Use Case 詳細描述

### 6.1 Use Case：使用者註冊

| 項目 | 內容 |
|---|---|
| Use Case | Register |
| Actor | User |
| 前置條件 | 使用者尚未登入 |
| 後置條件 | 建立使用者帳號 |
| 基本流程 | 使用者輸入 username、email、password；系統檢查 email 是否重複；密碼 hash 後存入資料庫 |
| 例外流程 | email 已存在，回傳錯誤訊息 |

---

### 6.2 Use Case：使用者登入

| 項目 | 內容 |
|---|---|
| Use Case | Login |
| Actor | User |
| 前置條件 | 使用者已註冊 |
| 後置條件 | 使用者成功登入系統 |
| 基本流程 | 使用者輸入 email 與 password；系統查詢使用者資料；驗證密碼是否正確；登入成功後回傳使用者資料 |
| 例外流程 | email 或 password 錯誤，回傳登入失敗訊息 |

---

### 6.3 Use Case：新增鬧鐘

| 項目 | 內容 |
|---|---|
| Use Case | Create Alarm |
| Actor | User |
| 前置條件 | 使用者已登入 |
| 後置條件 | 系統儲存一筆鬧鐘資料 |
| 基本流程 | 使用者選擇時間、音效、是否重複；系統讀取目前難度；建立鬧鐘資料 |
| 例外流程 | 時間格式錯誤或使用者未登入 |

---

### 6.4 Use Case：鬧鐘觸發

| 項目 | 內容 |
|---|---|
| Use Case | Trigger Alarm |
| Actor | System |
| 前置條件 | 使用者有啟用中的鬧鐘 |
| 後置條件 | 系統建立 alarm_event 並跳轉挑戰畫面 |
| 基本流程 | 系統檢查目前時間；若符合鬧鐘設定，播放音效並進入戰鬥畫面 |
| 例外流程 | 鬧鐘被停用，不觸發 |

---

### 6.5 Use Case：完成挑戰遊戲

| 項目 | 內容 |
|---|---|
| Use Case | Submit Game Result |
| Actor | User |
| 前置條件 | 鬧鐘已觸發，玩家正在挑戰 |
| 後置條件 | 系統記錄遊戲結果並更新獎勵 |
| 基本流程 | 玩家完成翻牌或迷宮；系統計算分數與傷害；建立 game_record；更新經驗值、連勝與難度 |
| 例外流程 | 挑戰失敗則增加失敗次數，必要時再次觸發鬧鐘 |

---

## 7. Class Diagram

```mermaid
classDiagram
    class User {
        +int id
        +string username
        +string email
        +string password_hash
        +datetime created_at
    }

    class UserProfile {
        +int id
        +int user_id
        +int exp
        +int level
        +int streak_count
        +int current_difficulty
        +int selected_alarm_sound_id
        +datetime updated_at
    }

    class Alarm {
        +int id
        +int user_id
        +time alarm_time
        +string label
        +string repeat_days
        +bool is_active
        +int sound_id
        +int difficulty
        +datetime created_at
    }

    class AlarmEvent {
        +int id
        +int alarm_id
        +int user_id
        +datetime triggered_at
        +string status
        +int snooze_count
        +datetime completed_at
    }

    class GameRecord {
        +int id
        +int alarm_event_id
        +int user_id
        +string game_type
        +int difficulty
        +int score
        +int attempts
        +bool is_success
        +int damage
        +datetime started_at
        +datetime completed_at
    }

    class AlarmSound {
        +int id
        +string name
        +string file_path
        +int unlock_level
    }

    class AuthService {
        +register(username, email, password)
        +login(email, password)
    }

    class AlarmService {
        +create_alarm(user_id, alarm_time, label)
        +trigger_alarm(alarm_id)
        +stop_alarm(alarm_event_id)
    }

    class GameService {
        +start_game(alarm_event_id, game_type)
        +submit_game_result(alarm_event_id, result)
        +calculate_damage(score, difficulty)
    }

    class RewardService {
        +add_exp(user_id)
        +update_level(user_id)
        +unlock_sound(user_id)
    }

    class DifficultyService {
        +update_streak(user_id, is_success)
        +calculate_next_difficulty(user_id)
    }

    User "1" --> "1" UserProfile
    User "1" --> "*" Alarm
    User "1" --> "*" AlarmEvent
    User "1" --> "*" GameRecord
    Alarm "1" --> "*" AlarmEvent
    AlarmEvent "1" --> "*" GameRecord
    AlarmSound "1" --> "*" Alarm

    AuthService --> User
    AlarmService --> Alarm
    AlarmService --> AlarmEvent
    GameService --> GameRecord
    RewardService --> UserProfile
    DifficultyService --> UserProfile
```

---

## 8. 後端分層 Architecture Diagram

```mermaid
flowchart TD
    FE[React Frontend]

    subgraph Backend[Flask Backend]
        Routes[Routes / Controllers]
        Services[Services]
        Repositories[Repositories]
        Models[Models]
    end

    DB[(PostgreSQL Database)]

    FE --> Routes
    Routes --> Services
    Services --> Repositories
    Repositories --> DB
    Repositories --> Models

    subgraph ServiceLayer[Service Examples]
        AuthService[AuthService]
        AlarmService[AlarmService]
        GameService[GameService]
        RewardService[RewardService]
        DifficultyService[DifficultyService]
    end

    Services --> ServiceLayer
```

### 後端分層說明

前端透過 API 呼叫 Flask routes，routes 負責接收 request 並呼叫 service。Service 負責處理系統邏輯，例如註冊登入、鬧鐘觸發、遊戲結果計算與獎勵更新。Repository 負責與 PostgreSQL 溝通，Model 則用來表示系統中的主要物件。

```txt
Frontend
→ Routes / Controllers
→ Services
→ Repositories
→ PostgreSQL Database
```

---

## 9. Sequence Diagram：註冊流程

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant AuthRoute
    participant AuthService
    participant UserRepository
    participant Database

    User->>Frontend: 輸入 username, email, password
    Frontend->>AuthRoute: POST /api/auth/register
    AuthRoute->>AuthService: register(username, email, password)
    AuthService->>UserRepository: find_by_email(email)
    UserRepository->>Database: SELECT user WHERE email
    Database-->>UserRepository: result

    alt Email already exists
        UserRepository-->>AuthService: existing user
        AuthService-->>AuthRoute: register failed
        AuthRoute-->>Frontend: 400 Email already exists
    else Email available
        AuthService->>AuthService: hash password
        AuthService->>UserRepository: create(username, email, password_hash)
        UserRepository->>Database: INSERT INTO users
        Database-->>UserRepository: new user
        UserRepository-->>AuthService: User
        AuthService-->>AuthRoute: register success
        AuthRoute-->>Frontend: 201 success
    end
```

---

## 10. Sequence Diagram：登入流程

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant AuthRoute
    participant AuthService
    participant UserRepository
    participant Database

    User->>Frontend: 輸入 email, password
    Frontend->>AuthRoute: POST /api/auth/login
    AuthRoute->>AuthService: login(email, password)
    AuthService->>UserRepository: find_by_email(email)
    UserRepository->>Database: SELECT user WHERE email
    Database-->>UserRepository: user data

    alt User not found
        UserRepository-->>AuthService: None
        AuthService-->>AuthRoute: login failed
        AuthRoute-->>Frontend: 401 Invalid email or password
    else User found
        AuthService->>AuthService: check password hash

        alt Password incorrect
            AuthService-->>AuthRoute: login failed
            AuthRoute-->>Frontend: 401 Invalid email or password
        else Password correct
            AuthService-->>AuthRoute: login success
            AuthRoute-->>Frontend: 200 success with user data
        end
    end
```

---

## 11. Sequence Diagram：鬧鐘觸發到完成遊戲

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant AlarmService
    participant GameService
    participant RewardService
    participant DifficultyService
    participant Database

    Frontend->>AlarmService: check alarm time
    AlarmService->>Database: create alarm_event
    AlarmService-->>Frontend: trigger alarm

    Frontend->>User: 播放鬧鐘音效並顯示怪獸
    User->>Frontend: 開始挑戰遊戲
    User->>Frontend: 完成翻牌 / 迷宮

    Frontend->>GameService: submit_game_result
    GameService->>Database: create game_record
    GameService->>GameService: calculate damage

    alt Monster HP <= 0
        GameService->>Database: update alarm_event status = completed
        GameService->>RewardService: add exp
        RewardService->>Database: update user_profile exp / level
        GameService->>DifficultyService: update streak and difficulty
        DifficultyService->>Database: update current_difficulty
        GameService-->>Frontend: success, stop alarm
    else Monster still alive
        GameService-->>Frontend: continue challenge
    end
```

---

## 12. Activity Diagram：起床戰鬥流程

```mermaid
flowchart TD
    A[鬧鐘時間到] --> B[播放鬧鐘音效]
    B --> C[建立 AlarmEvent]
    C --> D[顯示睡意怪獸]
    D --> E[選擇或進入挑戰遊戲]

    E --> F{挑戰是否成功?}

    F -- 是 --> G[計算傷害]
    G --> H[扣除怪獸血量]
    H --> I{怪獸 HP 是否歸零?}

    I -- 是 --> J[停止鬧鐘]
    J --> K[建立 GameRecord]
    K --> L[更新經驗值]
    L --> M[更新連勝]
    M --> N[調整隔天難度]
    N --> O[顯示勝利畫面]

    I -- 否 --> E

    F -- 否 --> P[增加失敗次數]
    P --> Q{失敗次數是否達上限?}
    Q -- 否 --> E
    Q -- 是 --> R[進入懲罰 / 10 分鐘後再次觸發]
    R --> B
```

---

## 13. 資料庫與 OO 對應

| Database Table | Model | Repository | Service |
|---|---|---|---|
| users | User | UserRepository | AuthService |
| user_profiles | UserProfile | ProfileRepository | RewardService / DifficultyService |
| alarms | Alarm | AlarmRepository | AlarmService |
| alarm_events | AlarmEvent | AlarmEventRepository | AlarmService |
| game_records | GameRecord | GameRecordRepository | GameService |
| alarm_sounds | AlarmSound | AlarmSoundRepository | RewardService |

---

## 14. MVP 範圍

為了讓專題能在有限時間內完成，第一版系統先以 MVP 為主。

### 必做功能

```txt
註冊 / 登入
鬧鐘設定
鬧鐘時間到跳轉遊戲
記憶翻牌遊戲
回聲迷宮簡化版
遊戲成功後停止鬧鐘
經驗值與等級
音效解鎖
連勝影響難度
```

### 加分功能

```txt
PWA
C 語言回聲引擎
WebAssembly 整合
即時聲音生成
複雜怪獸干擾
陷阱卡
材質反射率
```

---

## 15. Use Case Summary

本系統主要角色為使用者。使用者可以註冊、登入、設定鬧鐘、選擇鬧鐘音效，並在鬧鐘觸發後進入遊戲挑戰。當鬧鐘時間到達時，系統會建立一次鬧鐘觸發紀錄，播放鬧鐘音效，並導向起床戰鬥畫面。使用者必須完成記憶翻牌或回聲迷宮等小遊戲挑戰，才能對睡意怪獸造成傷害。當怪獸血量歸零後，系統會停止鬧鐘，記錄本次遊戲結果，並更新使用者的經驗值、連勝次數、等級與隔天難度。

主要 use cases 包含：

```txt
使用者註冊與登入
設定、編輯與刪除鬧鐘
選擇已解鎖的鬧鐘音效
鬧鐘觸發與進入戰鬥畫面
完成記憶翻牌挑戰
完成回聲迷宮挑戰
記錄遊戲結果
更新經驗值、連勝次數與難度
根據等級解鎖新的鬧鐘音效
```

---

## 16. 後端設計原則

本系統後端採用分層設計，將不同責任分開，以提升程式碼維護性與可擴充性。

```txt
Model：定義系統中的資料物件，例如 User、Alarm、GameRecord
Repository：負責與 PostgreSQL 資料庫溝通
Service：負責系統商業邏輯，例如登入註冊、鬧鐘觸發、遊戲結果處理
Route / Controller：負責接收前端 request 並回傳 response
```

此設計可以避免將 SQL、遊戲邏輯與 API 處理混在一起，使系統更容易測試與擴充。

---

## 17. 後端資料夾規劃

```txt
backend/
├── app.py
├── db.py
├── models/
│   ├── user.py
│   ├── user_profile.py
│   ├── alarm.py
│   ├── alarm_event.py
│   ├── game_record.py
│   └── alarm_sound.py
├── repositories/
│   ├── user_repository.py
│   ├── profile_repository.py
│   ├── alarm_repository.py
│   ├── alarm_event_repository.py
│   ├── game_record_repository.py
│   └── alarm_sound_repository.py
├── services/
│   ├── auth_service.py
│   ├── alarm_service.py
│   ├── game_service.py
│   ├── reward_service.py
│   └── difficulty_service.py
└── routes/
    ├── auth_routes.py
    ├── alarm_routes.py
    ├── game_routes.py
    └── profile_routes.py
```

---

## 18. 結論

本系統透過遊戲化方式改善傳統鬧鐘容易被直接關閉或按下貪睡的問題。使用者必須完成小遊戲挑戰並擊敗睡意怪獸後，才能真正停止鬧鐘。系統同時結合經驗值、連勝、難度調整與音效解鎖，使起床行為具有持續性的遊戲回饋。

在系統設計上，本專題將前端遊戲互動、後端商業邏輯與 PostgreSQL 資料庫分層處理。鬧鐘觸發後會建立 alarm_event，玩家完成小遊戲後產生 game_record，系統再根據 game_record 更新 user_profile 中的經驗值、連勝與難度，形成完整的資料與遊戲流程。