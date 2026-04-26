import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useLoginMutation, useRegisterMutation } from '../../../entities/user';

export default function LoginForm() {
  const navigate = useNavigate();
  const loginMut = useLoginMutation();
  const registerMut = useRegisterMutation();
  const [tab, setTab] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const isLoading = loginMut.isPending || registerMut.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const mut = tab === 0 ? loginMut : registerMut;
    try {
      await mut.mutateAsync({ email, password });
      navigate('/', { replace: true });
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Ошибка авторизации');
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Card sx={{ width: 400, mx: 2 }}>
        <CardContent>
          <Typography variant="h5" align="center" gutterBottom fontWeight={600}>
            OlegAsana
          </Typography>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ mb: 3 }}>
            <Tab label="Вход" />
            <Tab label="Регистрация" />
          </Tabs>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              label="Email"
              type="email"
              fullWidth
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{ mb: 2 }}
            />
            <TextField
              label="Пароль"
              type="password"
              fullWidth
              required
              inputProps={{ minLength: 6 }}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              sx={{ mb: 3 }}
            />
            <Button type="submit" variant="contained" fullWidth size="large" disabled={isLoading}>
              {tab === 0 ? 'Войти' : 'Зарегистрироваться'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
