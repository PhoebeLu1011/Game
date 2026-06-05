import { useNavigate } from 'react-router-dom';
import type { UserProfile, User } from '../../models';

export default function ProfilePage() {
  const navigate = useNavigate();
  // 假資料對接
  const profile: UserProfile = { id: 1, user_id: 1, exp: 70, level: 5, streak_count: 5, current_difficulty: 3, has_seen_story: true, updated_at: null };
  const user: User = { id: 1, username: "獵人_Jerem", email: "jerem@quest.com" };

  return (
    <div style={{ padding: '2rem', maxWidth: '500px', margin: '0 auto' }}>
      <button onClick={() => navigate('/')} style={{ background: 'none', color: 'var(--primary)', marginBottom: '1rem' }}> ➔ 返回儀表板</button>
      
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ fontSize: '4rem', background: '#0f172a', borderRadius: '50%', padding: '10px' }}>🛡️</div>
          <div>
            <h2 style={{ margin: 0, color: 'var(--primary)' }}>{user.username}</h2>
            <p style={{ color: 'var(--gold)', fontWeight: 'bold', margin: 0 }}>LV. {profile.level} 覺醒獵人</p>
          </div>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '8px' }}>
            <span>經驗值進度</span>
            <span>{profile.exp} %</span>
          </div>
          <div style={{ width: '100%', height: '12px', background: '#0f172a', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ width: `${profile.exp}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary), #a5f3fc)', boxShadow: '0 0 10px var(--primary)' }}></div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '1.5rem', borderRadius: '15px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>連勝紀錄</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#fbbf24' }}>{profile.streak_count} 🔥</div>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '1.5rem', borderRadius: '15px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>目前難度</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{profile.current_difficulty}</div>
          </div>
        </div>
      </div>
    </div>
  );
}