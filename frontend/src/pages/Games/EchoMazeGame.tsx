import { useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { submitEchoGame } from '../../api/gameApi'
import type { AlarmEvent } from '../../models/alarmEvent'
import type { MazeCell, MazeConfig, MazePosition } from '../../models/gameRecord'
import { GAME_STORAGE_KEYS, readGameStorage, writeGameStorage } from '../../utils/gameStorage'

// 1. 引入 C 語言編譯出的 WASM 初始化函式
// @ts-ignore
import initSonarWasm from '../../utils/sonar_wasm.js';

// 引入戰術圖標
import { 
  Radar, Radio, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, 
  MapPin, Skull, XCircle, Zap, Radiation 
} from 'lucide-react'

const rotationMap = {
  up: '0deg',
  down: '180deg',
  left: '-90deg',
  right: '90deg',
}

type Direction = keyof typeof rotationMap
type SavedMaze = { start: MazePosition; exit: MazePosition; grid: MazeCell[][] }

export default function EchoMazeGame() {
  const navigate = useNavigate()
  const audioCtx = useRef<AudioContext | null>(null)
  const startedAt = useRef(Date.now())

  // 2. 新增 WASM 模組狀態
  const [wasmModule, setWasmModule] = useState<any>(null);

  // 核心資料
  const [savedMaze] = useState<SavedMaze | null>(() => readGameStorage<SavedMaze>(GAME_STORAGE_KEYS.maze))
  const [grid] = useState<MazeCell[][]>(() => savedMaze?.grid ?? [])
  const [config] = useState<MazeConfig | null>(() => readGameStorage<MazeConfig>(GAME_STORAGE_KEYS.mazeConfig))
  const [gameRecord] = useState<any>(() => readGameStorage<any>(GAME_STORAGE_KEYS.gameRecord))
  
  // 遊戲狀態
  const [pos, setPos] = useState<MazePosition>(() => savedMaze?.start ?? { row: 1, col: 1 })
  const [exitPos] = useState<MazePosition>(() => savedMaze?.exit ?? { row: 5, col: 5 })
  const [facing, setFacing] = useState<Direction>('down')
  const [isPinging, setIsPinging] = useState(false)
  const [showStory, setShowStory] = useState(true)
  const [movePath, setMovePath] = useState<Direction[]>([]) 
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [timeLeft, setTimeLeft] = useState<number>(config?.time_limit ?? 45)

  // 戰鬥數據 (HP 條)
  const [monsterHp] = useState<number>(() => {
    const savedEvent = readGameStorage<AlarmEvent>(GAME_STORAGE_KEYS.alarmEvent)
    return savedEvent ? (savedEvent.monster_hp / savedEvent.max_monster_hp) * 100 : 50
  })

  // 3. 組件載入時初始化 C 語言 WASM 引擎
  useEffect(() => {
    initSonarWasm().then((instance: any) => {
      setWasmModule(instance);
      console.log("C Engine Ready");
    });
  }, []);

  // 計時器邏輯
  useEffect(() => {
    if (showStory || isSubmitting || timeLeft <= 0) return
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          void finishMaze(pos, movePath, false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [showStory, timeLeft, isSubmitting])

  const initAudio = () => {
    if (!audioCtx.current) {
      const AudioContextConstructor = window.AudioContext || (window as any).webkitAudioContext
      audioCtx.current = new AudioContextConstructor()
    }
  }

  const isWalkable = (row: number, col: number) => {
    const cell = grid[row]?.[col]
    return cell && cell.type !== 'wall'
  }

  // 4. 修改後的 triggerSonar：呼叫 C 語言引擎產生音訊
  const triggerSonar = async () => {
    // 1. 確保音訊環境已啟動
    if (!audioCtx.current) {
      audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    // 瀏覽器安全政策：如果音訊是被掛起的，必須手動恢復
    if (audioCtx.current.state === 'suspended') {
      await audioCtx.current.resume();
    }

    if (isPinging || !wasmModule) {
      console.log("❌ 模組未就緒或正在 Ping 中", { isPinging, hasWasm: !!wasmModule });
      return;
    }

    setIsPinging(true);
    setTimeout(() => setIsPinging(false), 800);

    // 計算距離 (維持原邏輯)
    let dist = 0;
    let dr = 0, dc = 0;
    if (facing === 'up') dr = -1; else if (facing === 'down') dr = 1;
    else if (facing === 'left') dc = -1; else if (facing === 'right') dc = 1;
    let cr = pos.row, cc = pos.col;
    while (isWalkable(cr + dr, cc + dc)) { cr += dr; cc += dc; dist++; }

    console.log(`📡 偵測方向: ${facing}, 距離: ${dist}`);

    try {
      // 2. 呼叫 C 語言引擎
      const delayFactor = 0.4;
      const bufferPtr = wasmModule._generate_sonar_waveform(dist, delayFactor);
      
      if (bufferPtr === 0) {
        console.error("❌ C 語言記憶體分配失敗 (NULL Pointer)");
        return;
      }

      // 3. 提取數據 (44100 * 3 秒)
      const sampleCount = 44100 * 3;
      // 重要：重新檢查 module.HEAPF32 是否正確
      const audioData = new Float32Array(wasmModule.HEAPF32.buffer, bufferPtr, sampleCount);

      // 4. 播放數據
      const audioBuffer = audioCtx.current.createBuffer(1, sampleCount, 44100);
      audioBuffer.getChannelData(0).set(audioData);

      const source = audioCtx.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.current.destination);
      source.start();

      console.log("🔊 聲音已送往播放器");

      // 5. 釋放 C 記憶體
      wasmModule._free_buffer(bufferPtr);
    } catch (error) {
      console.error("❌ 呼叫 C 引擎出錯:", error);
    }
  };

  const finishMaze = async (finalPos: MazePosition, finalMovePath: Direction[], reachedExit = true) => {
    if (!gameRecord || isSubmitting) return
    setIsSubmitting(true)
    try {
      const result = await submitEchoGame({
        game_record_id: gameRecord.id,
        moves: finalMovePath.length,
        move_path: finalMovePath,
        time_used: Math.floor((Date.now() - startedAt.current) / 1000),
        reached_exit: reachedExit,
        final_position: finalPos,
      })
      writeGameStorage(GAME_STORAGE_KEYS.alarmEvent, result.alarm_event)
      
      if (result.reward) writeGameStorage(GAME_STORAGE_KEYS.dailyWakeReward, result.reward)
      
      const alarmEvent = result.alarm_event as AlarmEvent
      if (alarmEvent.status === 'completed') navigate('/result')
      else navigate('/failed')
    } catch (err) { navigate('/failed') }
    finally { setIsSubmitting(false) }
  }

  const handleMove = (dr: number, dc: number, moveDir: Direction) => {
    setFacing(moveDir)
    if (isSubmitting || timeLeft <= 0) return
    const target = { row: pos.row + dr, col: pos.col + dc }
    if (isWalkable(target.row, target.col)) {
      const nextPath = [...movePath, moveDir]
      setMovePath(nextPath); setPos(target)
      if (target.row === exitPos.row && target.col === exitPos.col) {
        setTimeout(() => void finishMaze(target, nextPath), 500)
      }
    }
  }

  const cellSize = grid.length >= 11 ? 30 : grid.length >= 9 ? 34 : 42

  return (
    <div className="h-full flex flex-col bg-[#020617] text-white p-6 relative overflow-hidden">
      {/* 1. 背景裝飾 (與記憶翻牌統一) */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center">
        <Radiation size={400} />
      </div>

      {/* 2. HUD 頂部 (與記憶翻牌統一) */}
      <header className="flex justify-between items-end mb-4 z-10">
        <div>
          <div className="text-[0.6rem] tracking-[0.3em] text-emerald-400 font-black uppercase">G-Defense System</div>
          <div className="text-xl font-black italic text-white uppercase">Deep Sonar Scan</div>
        </div>
        <div className="text-right">
          <div className="text-[0.6rem] font-bold text-emerald-500 uppercase">Sync_Limit</div>
          <div className={`text-2xl font-mono font-black ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}>
            {timeLeft}s
          </div>
        </div>
      </header>

      {/* 3. 狀態條 (與記憶翻牌統一) */}
      <div className="space-y-3 mb-6 z-10">
        <div className="flex justify-between text-[0.6rem] font-bold tracking-tighter">
          <span className="text-red-500 uppercase">Monster Vitality</span>
          <span className="text-red-500">{Math.round(monsterHp)}%</span>
        </div>
        {/* 怪獸 HP 條 */}
        <div className="h-2 w-full bg-slate-900 rounded-full border border-red-500/20 overflow-hidden shadow-[0_0_10px_rgba(239,68,68,0.1)]">
          <div 
            className="h-full bg-red-600 transition-all duration-500 shadow-[0_0_15px_#ef4444]" 
            style={{ width: `${monsterHp}%` }} 
          />
        </div>
        {/* 同步進度條 */}
        <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
          <div 
            className="h-full bg-emerald-400 transition-all duration-1000 linear" 
            style={{ width: `${(timeLeft / (config?.time_limit ?? 45)) * 100}%` }} 
          />
        </div>
      </div>

      {/* 4. 遊戲迷宮網格區域 (隱形地圖 + 玩家白點) */}
      <div className="flex-1 relative flex items-center justify-center bg-radial-at-c from-[#064e3b]/20 to-transparent z-10 overflow-hidden rounded-3xl border border-emerald-500/10">
        <div className="absolute text-[12rem] opacity-[0.02] pointer-events-none">🦖</div>
        
        <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${grid[0]?.length || 7}, ${cellSize}px)` }}>
          {grid.map((row, r) => row.map((cell, c) => (
            <div key={`${r}-${c}`} style={{ width: `${cellSize}px`, height: `${cellSize}px` }} className="relative flex items-center justify-center">
              
              {/* EXIT 標示 */}
              {r === exitPos.row && c === exitPos.col && (
                <div className="text-gold font-black text-[0.6rem] text-center animate-pulse drop-shadow-[0_0_8px_#f1c40f]">EXIT</div>
              )}

              {/* 玩家核心位置與聲納波紋 */}
              {r === pos.row && c === pos.col && (
                <div className="relative w-full h-full flex items-center justify-center">
                  {/* 玩家白點 */}
                  <div className="w-3.5 h-3.5 bg-white rounded-full shadow-[0_0_15px_#10b981] z-20" />
                  
                  {/* 聲納波紋動畫 */}
                  {isPinging && (
                    <div className="sonar-cone" style={{ 
                      position: 'absolute', width: '300px', height: '300px', 
                      background: 'rgba(16, 185, 129, 0.25)', borderRadius: '50%',
                      top: '50%', left: '50%',
                      transform: `translate(-50%, -50%) rotate(${rotationMap[facing]})`,
                      clipPath: 'polygon(50% 50%, 32% 0%, 68% 0%)',
                      zIndex: 5
                    }} />
                  )}
                </div>
              )}
            </div>
          )))}
        </div>
      </div>

      {/* 5. 戰術控制盤 (移動與 PING) */}
      <div className="mt-6 z-20">
        <div className="grid grid-cols-3 gap-3 max-w-[220px] mx-auto">
          <div />
          <button className="bg-slate-800 border border-emerald-500/30 p-3 rounded-xl flex justify-center active:bg-emerald-500/20" onClick={() => handleMove(-1, 0, 'up')}>
            <ChevronUp size={24} className="text-emerald-400" />
          </button>
          <div />
          
          <button className="bg-slate-800 border border-emerald-500/30 p-3 rounded-xl flex justify-center active:bg-emerald-500/20" onClick={() => handleMove(0, -1, 'left')}>
            <ChevronLeft size={24} className="text-emerald-400" />
          </button>
          
          <div className="flex justify-center items-center">
            <button 
              onClick={triggerSonar} 
              className="bg-sky-500 w-14 h-14 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(56,189,248,0.5)] active:scale-90 transition-all border-2 border-sky-300"
            >
              <Radar className="text-white" size={28} />
            </button>
          </div>
          
          <button className="bg-slate-800 border border-emerald-500/30 p-3 rounded-xl flex justify-center active:bg-emerald-500/20" onClick={() => handleMove(0, 1, 'right')}>
            <ChevronRight size={24} className="text-emerald-400" />
          </button>
          
          <div />
          <button className="bg-slate-800 border border-emerald-500/30 p-3 rounded-xl flex justify-center active:bg-emerald-500/20" onClick={() => handleMove(1, 0, 'down')}>
            <ChevronDown size={24} className="text-emerald-400" />
          </button>
          <div />
        </div>

        {/* 6. 放棄按鈕 (與記憶翻牌完全統一) */}
        <button 
          className="mt-6 w-full border border-red-500/50 text-red-500 py-3 rounded-xl text-xs font-black tracking-[0.2em] hover:bg-red-500/10 active:scale-95 transition-all"
          onClick={() => void finishMaze(pos, movePath, false)}
        >
          ABORT CHALLENGE
        </button>
      </div>

      {/* 5. 前導指令視窗：文字與框架 100% 保留 */}
      {showStory && (
        <div className="absolute inset-0 bg-black/90 z-[100] flex items-center justify-center p-8 backdrop-blur-md">
          <div className="bg-[#0f172a] border border-emerald-500/50 p-8 rounded-3xl text-center max-w-sm shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            
            <div className="text-emerald-400 mb-4 flex justify-center">
              <Radio size={48} className="animate-pulse" />
            </div>

            <h3 className="text-emerald-400 font-black text-xl mb-4 tracking-tighter">回聲迷宮</h3>

            <p className="text-slate-400 text-sm leading-loose mb-8">
              視覺訊號已中斷。白點為當前座標。<br/>
              請在看不到路的迷宮中，靠著回聲走到 <span className="text-gold font-bold">EXIT</span>。<br/>
              <span className="text-emerald-400 font-bold">PING 回聲延遲越長</span> 表示 路徑越深。<br/>
              難度：<span className="text-white">LEVEL {config?.difficulty}</span>
            </p>

            <button 
              className="w-full bg-emerald-500 text-black py-4 rounded-2xl font-black tracking-widest hover:bg-emerald-400 transition-all"
              onClick={() => {
                startedAt.current = Date.now();
                setShowStory(false);
              }}
            >
              啟動聲納
            </button>
          </div>
        </div>
      )}

      <style>{`
        .sonar-cone { animation: sonar-expand 0.8s ease-out forwards; }
        @keyframes sonar-expand {
          from { transform: translate(-50%, -50%) rotate(${rotationMap[facing]}) scale(0); opacity: 1; }
          to { transform: translate(-50%, -50%) rotate(${rotationMap[facing]}) scale(1.6); opacity: 0; }
        }
      `}</style>
    </div>
  );
}