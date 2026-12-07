import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import AppLayout from './AppLayout';
import TreePage from '../pages/TreePage';
import CreateWishPage from '../pages/CreateWishPage';
import MyWishPage from '../pages/MyWishPage';
import ProjectPage from '../pages/ProjectPage';
import RulesPage from '../pages/RulesPage';
import AdminPage from '../pages/AdminPage';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<TreePage />} />
            <Route path="/create" element={<CreateWishPage />} />
            <Route path="/my-wish" element={<MyWishPage />} />
            <Route path="/about" element={<ProjectPage />} />
            <Route path="/rules" element={<RulesPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
