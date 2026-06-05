import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// 1 = 牆壁 (不可通行), 0 = 路徑 (可通行)
const MAZE_MAP = [
  [1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 1],
  [1, 0, 1, 0, 1, 0, 1],
  [1, 0, 1, 0, 0, 0, 1],
  [1, 0, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1]
];

const EXIT_POS = { r: 5, c: 5 };

export default function EchoMazeGame() {
  const navigate = useNavigate();
  const audioCtx = useRef<AudioContext | null>(null);
  
  const [pos, setPos] = useState({ r: 1, c: 1 }); // 玩家座標
  const [facing, setFacing] = useState<'up' | 'down' | 'left' | 'right'>('down'); // 朝向
  const [isPinging, setIsPinging] = useState(false);
  const [showStory, setShowStory] = useState(true);

  // 初始化音訊
  const initAudio = () => {
    if (!audioCtx.current) {
      audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  // 核心：發射聲納並計算延遲 (已移除發射音，顯著拉長延遲感)
  const triggerSonar = () => {
    initAudio();
    if (isPinging) return;

    setIsPinging(true);
    setTimeout(() => setIsPinging(false), 800);

    // 1. 計算正前方距離
    let dist = 0;
    let dr = 0, dc = 0;
    if (facing === 'up') dr = -1;
    else if (facing === 'down') dr = 1;
    else if (facing === 'left') dc = -1;
    else if (facing === 'right') dc = 1;

    let checkR = pos.r;
    let checkC = pos.c;

    // 持續向前探測直到撞牆 (1)
    while (MAZE_MAP[checkR + dr] && MAZE_MAP[checkR + dr][checkC + dc] === 0) {
      checkR += dr;
      checkC += dc;
      dist++;
    }

    // 2. 播放物理回聲 (大幅增加延遲時間)
    const ctx = audioCtx.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    // 延遲修正：每一格空格增加 0.4 秒 (明顯的時間差)
    // 距離 0 = 立即響起 | 距離 3 = 1.2秒後響起
    const echoDelay = dist * 0.4; 

    osc.connect(gain).connect(ctx.destination);
    osc.frequency.setValueAtTime(440, ctx.currentTime + echoDelay); // A4
    
    const playTime = ctx.currentTime + echoDelay;
    
    osc.start(playTime);
    gain.gain.setValueAtTime(0.5, playTime);
    gain.gain.exponentialRampToValueAtTime(0.001, playTime + 0.3);
    osc.stop(playTime + 0.4);
  };

  // 核心：移動與碰撞偵測 (修正轉向邏輯)
  const handleMove = (dr: number, dc: number, moveDir: 'up' | 'down' | 'left' | 'right') => {
    // 無論是否撞牆，都要立即更新玩家朝向
    setFacing(moveDir);

    const targetR = pos.r + dr;
    const targetC = pos.c + dc;

    // 真正的碰撞檢查：如果是 0 才能前進
    if (MAZE_MAP[targetR] && MAZE_MAP[targetR][targetC] === 0) {
      setPos({ r: targetR, c: targetC });
      if (targetR === EXIT_POS.r && targetC === EXIT_POS.c) {
        setTimeout(() => navigate('/result'), 500);
      }
    }
  };

  // 定義旋轉角度
  const rotationMap = {
    up: '0deg',
    down: '180deg',
    left: '-90deg',
    right: '90deg'
  };

  return (
    <div style={{ height: '100%', backgroundColor: '#020617', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ padding: '20px', borderBottom: '1px solid var(--primary)' }}>
        <div className="hud-label">STAGE 02: 哥吉拉巢穴探測</div>
        <div style={{ color: 'var(--primary)', fontSize: '0.7rem', marginTop: '5px' }}>
          感測器方向：{facing.toUpperCase()}
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(circle, #064e3b 0%, #020617 90%)' }}>
        
        {/* 背景怪獸水印 */}
        <div style={{ position: 'absolute', fontSize: '15rem', opacity: 0.05, pointerEvents: 'none' }}>🦖</div>

        {/* 7x7 遊戲網格 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 45px)', gridTemplateRows: 'repeat(7, 45px)' }}>
          {MAZE_MAP.map((row, r) => row.map((cell, c) => (
            <div key={`${r}-${c}`} style={{ width: '45px', height: '45px', position: 'relative' }}>
              
              {/* EXIT */}
              {r === EXIT_POS.r && c === EXIT_POS.c && (
                <div style={{ color: 'var(--gold)', fontWeight: 'bold', fontSize: '0.8rem', textAlign: 'center', lineHeight: '45px', textShadow: '0 0 10px var(--gold)', animation: 'pulse 1s infinite' }}>EXIT</div>
              )}
              
              {/* 玩家點 */}
              {r === pos.r && c === pos.c && (
                <div style={{ 
                  width: '14px', height: '14px', background: '#fff', borderRadius: '50%', 
                  boxShadow: '0 0 15px var(--primary)', position: 'absolute', top: '15.5px', left: '15.5px', zIndex: 10 
                }} />
              )}

              {/* 聲納波紋 (鎖定白點位置) */}
              {r === pos.r && c === pos.c && isPinging && (
                <div className="sonar-cone" style={{ 
                  position: 'absolute', width: '300px', height: '300px', 
                  background: 'rgba(16, 185, 129, 0.2)', top: '-128px', left: '-128px', zIndex: 5, borderRadius: '50%',
                  transform: `rotate(${rotationMap[facing]})`, // 修正：強制旋轉
                  clipPath: 'polygon(50% 50%, 35% 0%, 65% 0%)' // 60 度扇形
                }} />
              )}
            </div>
          )))}
        </div>
      </div>

      {/* 控制盤 */}
      <div className="glass-panel" style={{ margin: '15px', borderRadius: '30px', padding: '15px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          <div />
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(-1, 0, 'up')}>▲</button>
          <div />
          
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(0, -1, 'left')}>◀</button>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <button onClick={triggerSonar} style={{ background: 'var(--accent)', borderRadius: '50%', width: '55px', height: '55px', color: '#fff', border: 'none', fontWeight: 'bold' }}>PING</button>
          </div>
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(0, 1, 'right')}>▶</button>
          
          <div />
          <button className="game-btn" style={{ padding: '15px' }} onClick={() => handleMove(1, 0, 'down')}>▼</button>
          <div />
        </div>
      </div>

      {showStory && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(2, 6, 23, 0.98)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '30px', textAlign: 'center' }}>
          <div className="glass-panel">
            <h3 style={{ color: 'var(--accent)', marginBottom: '15px' }}>[ 指令：深海潛行 ]</h3>
            <p style={{ fontSize: '0.85rem', lineHeight: '1.7', color: 'var(--text-dim)' }}>
              前方視覺已被屏障。白點為你的座標，找到 <strong>EXIT</strong> 執行核心打擊。<br/><br/>
              <strong>回聲秒數越長 = 前方路越深</strong><br/>
              <strong>回聲馬上響起 = 撞牆</strong><br/>
            </p>
            <button className="game-btn" style={{ width: '100%', marginTop: '20px', background: 'var(--accent)' }} onClick={() => setShowStory(false)}>初始化系統</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
        .sonar-cone { animation: cone-expand 0.7s ease-out forwards; }
        @keyframes cone-expand { from { transform: scale(0) rotate(${rotationMap[facing]}); opacity: 1; } to { transform: scale(1.4) rotate(${rotationMap[facing]}); opacity: 0; } }
      `}</style>
    </div>
  );
}