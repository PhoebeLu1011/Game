import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import StoryPage from './pages/Auth/StoryPage';
import AlarmDashboard from './pages/Dashboard/AlarmDashboard';
import ProfilePage from './pages/Profile/ProfilePage';
import MonsterBattle from './pages/Battle/MonsterBattle';
import MemoryCardGame from './pages/Games/MemoryCardGame';
import EchoMazeGame from './pages/Games/EchoMazeGame';
import BattleResult from './pages/Results/BattleResult';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Routes>
          {/* 預設導向登入 */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/story" element={<StoryPage />} />
          <Route path="/dashboard" element={<AlarmDashboard />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/battle" element={<MonsterBattle />} />
          <Route path="/game/memory" element={<MemoryCardGame />} />
          <Route path="/game/echo" element={<EchoMazeGame />} />
          <Route path="/result" element={<BattleResult />} />

          {/* 若路徑錯誤自動導回登入 */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;