import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { SpaceProvider } from '@/contexts/SpaceContext';
import { RequireAuth } from '@/components/auth/RequireAuth';
import AccessCodeGuard from '@/components/auth/AccessCodeGuard';
import { Toaster } from '@/components/ui/toaster';
import Header from '@/components/common/Header';
import routes from './routes';

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <SpaceProvider>
          <Toaster />
          <RequireAuth whiteList={['/login']}>
            <AccessCodeGuard>
              <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow">
                  <Routes>
                    {routes.map((route, index) => (
                      <Route key={index} path={route.path} element={route.element} />
                    ))}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
              </div>
            </AccessCodeGuard>
          </RequireAuth>
        </SpaceProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;
