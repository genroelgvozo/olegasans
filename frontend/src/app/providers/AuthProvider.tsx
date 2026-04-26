import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from '../../shared/api/client';
import { userKeys } from '../../entities/user';

/**
 * Подписывает axios-интерцептор: при провале refresh-токена обнуляем
 * useCurrentUser в кеше → ProtectedRoute уводит пользователя на /login.
 * Никакого собственного контекста не создаём — компоненты ходят за
 * данными напрямую через useCurrentUser/useLoginMutation/...
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  useEffect(() => {
    setUnauthorizedHandler(() => {
      qc.setQueryData(userKeys.current, null);
    });
    return () => setUnauthorizedHandler(null);
  }, [qc]);
  return <>{children}</>;
}
