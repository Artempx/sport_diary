// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import SchedulePage from './pages/SchedulePage';
import TemplatesPage from './pages/TemplatesPage';
import CreateTemplatePage from './pages/CreateTemplatePage.jsx';
import Layout from './components/Layout';
import ExercisesPage from './pages/ExercisesPage';
import StatsPage from './pages/StatsPage';
import { Toaster } from 'react-hot-toast';

const PrivateRoute = ({ children }) => {
  const isAuth = !!localStorage.getItem('jwt_token');
  return isAuth ? <Layout>{children}</Layout> : <Navigate to="/login" />;
};

function App() {
  const isAuth = !!localStorage.getItem('jwt_token');

  return (
    <Router>
      
      
      <Toaster 
        position="top-center" 
        toastOptions={{
          duration: 3000, 
          style: {
            background: '#1e293b', 
            color: '#f8fafc',      
            border: '1px solid #334155',
            borderRadius: '10px',
            fontSize: '14px'
          },
          success: {
            iconTheme: {
              primary: '#a855f7', 
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444', 
              secondary: '#fff',
            },
          }
        }} 
      />
      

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