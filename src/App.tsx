import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { BookOpen, MessageSquareText } from 'lucide-react';
import ModelsReader from './components/ModelsReader';
import ChatGuide from './components/ChatGuide';

export default function App() {
  return (
    <div>
      <header className="app-topbar">
        <div className="app-brand">
          <span className="app-brand-dot" />
          <span>Chat Guide</span>
          <span className="brand-sub" style={{ fontWeight: 400, color: '#76808A', fontSize: 13 }}>
            个人阅读与沟通手册
          </span>
        </div>

        <nav className="app-nav" aria-label="主导航">
          <NavLink
            to="/models"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <BookOpen size={15} />
            <span>《Models》双语阅读器</span>
          </NavLink>
          <NavLink
            to="/guide"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <MessageSquareText size={15} />
            <span>1对1自然聊天手册</span>
          </NavLink>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to="/models" replace />} />
        <Route path="/models" element={<ModelsReader />} />
        <Route path="/models/:chapterId" element={<ModelsReader />} />
        <Route path="/guide" element={<ChatGuide />} />
        <Route path="*" element={<Navigate to="/models" replace />} />
      </Routes>
    </div>
  );
}
