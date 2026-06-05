import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

export default function MemoryCardGame() {
  const navigate = useNavigate();
  const [showStory, setShowStory] = useState(true);
  const [gameState, setGameState] = useState({
    cards: [] as any[], flippedIds: [] as string[], matched: 0, hp: 100, isLocked: false
  });

  const init = useCallback(() => {
    const syms = ['🦖', '☢️', '⚡', '🌋', '🩸', '💀', '🌀', '🔱'];
    let deck = [...syms, ...syms].map((v, i) => ({ id: i.toString(), value: v, status: 'hidden' }));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    setGameState(prev => ({ ...prev, cards: deck, matched: 0, hp: 100 }));
  }, []);

  useEffect(() => { init(); }, [init]);

  const handleCard = (id: string) => {
    if (gameState.isLocked || gameState.flippedIds.length >= 2) return;
    const card = gameState.cards.find(c => c.id === id);
    if (!card || card.status !== 'hidden') return;

    const nextCards = gameState.cards.map(c => c.id === id ? { ...c, status: 'revealed' } : c);
    const nextFlipped = [...gameState.flippedIds, id];
    setGameState(prev => ({ ...prev, cards: nextCards, flippedIds: nextFlipped }));

    if (nextFlipped.length === 2) {
      setGameState(prev => ({ ...prev, isLocked: true }));
      setTimeout(() => {
        const [id1, id2] = nextFlipped;
        const c1 = nextCards.find(c => c.id === id1);
        const c2 = nextCards.find(c => c.id === id2);
        if (c1?.value === c2?.value) {
          const matchedCards = nextCards.map(c => (c.id === id1 || c.id === id2) ? { ...c, status: 'matched' } : c);
          const newMatched = gameState.matched + 1;
          setGameState(prev => ({ ...prev, cards: matchedCards, flippedIds: [], matched: newMatched, hp: 100 - (newMatched * 6.25), isLocked: false }));
          if (newMatched === 8) setTimeout(() => navigate('/game/echo'), 1000);
        } else {
          setGameState(prev => ({ ...prev, cards: nextCards.map(c => (c.id === id1 || c.id === id2) ? { ...c, status: 'hidden' } : c), flippedIds: [], isLocked: false }));
        }
      }, 700);
    }
  };

  return (
    <div style={{ height: '100%', padding: '25px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* 背景怪獸水印 */}
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '20rem', opacity: 0.05, pointerEvents: 'none' }}>🦖</div>
      
      <div className="hud-label">STAGE 01: MEMORY OVERRIDE</div>
      <div style={{ margin: '15px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', color: 'var(--danger)', marginBottom: '5px' }}><span>MONSTER HP</span><span>{Math.round(gameState.hp)}%</span></div>
        <div style={{ height: '8px', background: '#000', borderRadius: '4px', border: '1px solid var(--primary)', overflow: 'hidden' }}>
          <div style={{ width: `${gameState.hp}%`, height: '100%', background: 'var(--primary)', boxShadow: '0 0 10px var(--primary)', transition: '0.3s' }} />
        </div>
      </div>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', alignContent: 'center' }}>
        {gameState.cards.map(c => (
          <div key={c.id} onClick={() => handleCard(c.id)} style={{ aspectRatio: '1', background: c.status === 'hidden' ? 'var(--panel)' : 'var(--primary)', border: '1px solid var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', opacity: c.status === 'matched' ? 0.3 : 1, transition: '0.3s' }}>
            {c.status !== 'hidden' ? c.value : '?'}
          </div>
        ))}
      </div>

      {showStory && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(2, 6, 23, 0.98)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '30px', textAlign: 'center' }}>
          <div className="glass-panel">
            <h3 style={{ color: 'var(--primary)' }}>[ 指令：意識重組 ]</h3>
            <p style={{ fontSize: '0.85rem', lineHeight: '1.7', color: 'var(--text-dim)' }}>哥吉拉釋放了電磁干擾，你的記憶已破碎。找出配對的記憶碼以削弱其 50% 的生命體徵。</p>
            <button className="game-btn" style={{ width: '100%', marginTop: '20px' }} onClick={() => setShowStory(false)}>啟動連結</button>
          </div>
        </div>
      )}
    </div>
  );
}