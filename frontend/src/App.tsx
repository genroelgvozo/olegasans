import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme';
import QueryProvider from './app/providers/QueryProvider';
import { AuthProvider } from './store/AuthContext';
import { DataProvider } from './store/DataContext';
import { LoginPage } from './pages/login';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import MainPage from './components/MainPage';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryProvider>
        <BrowserRouter>
          <AuthProvider>
            <DataProvider>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/" element={
                  <ProtectedRoute>
                    <MainPage />
                  </ProtectedRoute>
                } />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </DataProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryProvider>
    </ThemeProvider>
  );
}
