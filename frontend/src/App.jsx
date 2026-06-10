// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import SchedulePage from './pages/SchedulePage';
import TemplatesPage from './pages/TemplatesPage';
import CreateTemplatePage from './pages/CreateTemplatePage.jsx';
import Layout from './components/Layout';
import ExercisesPage from './pages/ExercisesPage';
import StatsPage from './pages/StatsPage';
// Обертка для захищених роутів
const PrivateRoute = ({ children }) => {
  const isAuth = !!localStorage.getItem('jwt_token');
  return isAuth ? <Layout>{children}</Layout> : <Navigate to="/login" />;
};

function App() {
  const isAuth = !!localStorage.getItem('jwt_token');

  return (
    <Router>
      <Routes>
        {/* Сторінка логіну */}
        <Route path="/login" element={!isAuth ? <AuthPage /> : <Navigate to="/schedule" />} />
        
        {/* Захищені сторінки */}
        <Route path="/schedule" element={<PrivateRoute><SchedulePage /></PrivateRoute>} />
        <Route path="/templates" element={<PrivateRoute><TemplatesPage /></PrivateRoute>} />
        <Route path="/templates/new" element={<PrivateRoute><CreateTemplatePage /></PrivateRoute>} />
        <Route path="/templates/edit/:id" element={<PrivateRoute><CreateTemplatePage /></PrivateRoute>} />
        <Route path="/exercises" element={<PrivateRoute><ExercisesPage /></PrivateRoute>} />
        <Route path="/stats" element={<PrivateRoute><StatsPage /></PrivateRoute>} />
        {/* Головна сторінка — теж на календар */}
        <Route path="/" element={<Navigate to="/schedule" />} />

        {/* Все інше — редирект */}
        <Route path="*" element={<Navigate to={isAuth ? "/schedule" : "/login"} />} />
      </Routes>
    </Router>
  );
}

export default App;