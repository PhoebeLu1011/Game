import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import StoryPage from './pages/Auth/StoryPage';
import AlarmDashboard from './pages/Dashboard/AlarmDashboard';
import BattleFailure from './pages/Results/BattleFailure'; 
import ProfilePage from './pages/Profile/ProfilePage';
import MonsterBattle from './pages/Battle/MonsterBattle';
import MemoryCardGame from './pages/Games/MemoryCardGame';
import EchoMazeGame from './pages/Games/EchoMazeGame';
import BattleResult from './pages/Results/BattleResult';
import { RequireAuth } from './context/RequireAuth';
import { RequireStoryCompleted } from './context/RequireStoryCompleted';
import { AlarmMonitor } from './context/AlarmMonitor';
import './App.css';

function App() {
  return (
    <Router>
      <AlarmMonitor />
      <div className="app-container">
        <Routes>
          {/* 預設導向登入 */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/story" element={<RequireAuth><StoryPage /></RequireAuth>} />
          
          {/* 受保護的挑戰路徑 */}
          <Route path="/dashboard" element={<RequireStoryCompleted><AlarmDashboard /></RequireStoryCompleted>} />
          <Route path="/profile" element={<RequireStoryCompleted><ProfilePage /></RequireStoryCompleted>} />
          <Route path="/battle" element={<RequireStoryCompleted><MonsterBattle /></RequireStoryCompleted>} />
          <Route path="/game/memory" element={<RequireStoryCompleted><MemoryCardGame /></RequireStoryCompleted>} />
          <Route path="/game/echo" element={<RequireStoryCompleted><EchoMazeGame /></RequireStoryCompleted>} />
          <Route path="/result" element={<RequireStoryCompleted><BattleResult /></RequireStoryCompleted>} />
          <Route path="/failed" element={<RequireStoryCompleted><BattleFailure /></RequireStoryCompleted>} /> 

          {/* 萬用導向 */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;