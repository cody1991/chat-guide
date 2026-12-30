import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { BookOpen, Compass, MessageSquareText } from 'lucide-react';
import HomePage from './components/HomePage';
import ScenariosPage from './components/ScenariosPage';
import ModelsReader from './components/ModelsReader';

export default function App() {
  return (
    <div>
      <header className="app-topbar">
        <Link to="/" className="app-brand">
          <span className="app-brand-dot" />
          <span>Chat Guide</span>
          <span className="brand-sub" style={{ fontWeight: 400, color: '#76808A', fontSize: 13 }}>
            个人阅读与沟通手册
          </span>
        </Link>

        <nav className="app-nav" aria-label="主导航">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <Compass size={15} />
            <span>首页</span>
          </NavLink>
          <NavLink
            to="/scenarios"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <MessageSquareText size={15} />
            <span>500 场景库</span>
          </NavLink>
          <NavLink
            to="/models"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <BookOpen size={15} />
            <span>《Models》双语</span>
          </NavLink>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/scenarios" element={<ScenariosPage />} />
        <Route path="/scenarios/:cat" element={<ScenariosPage />} />
        <Route path="/models" element={<ModelsReader />} />
        <Route path="/models/:chapterId" element={<ModelsReader />} />
        <Route path="/guide" element={<Navigate to="/scenarios" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
