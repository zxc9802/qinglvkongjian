import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { getAccessibleSpaces } from '@/db/api';
import type { Profile } from '@/types/types';

interface SpaceContextType {
  currentSpaceOwnerId: string | null;
  setCurrentSpaceOwnerId: (ownerId: string | null) => void;
  availableSpaces: Profile[];
  loadSpaces: () => Promise<void>;
  isLoading: boolean;
}

const SpaceContext = createContext<SpaceContextType | undefined>(undefined);

export function SpaceProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [currentSpaceOwnerId, setCurrentSpaceOwnerIdState] = useState<string | null>(null);
  const [availableSpaces, setAvailableSpaces] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 从localStorage加载当前空间
  useEffect(() => {
    if (profile) {
      const savedSpaceId = localStorage.getItem('currentSpaceOwnerId');
      if (savedSpaceId) {
        setCurrentSpaceOwnerIdState(savedSpaceId);
      } else {
        // 默认使用自己的空间
        setCurrentSpaceOwnerIdState(profile.id);
        localStorage.setItem('currentSpaceOwnerId', profile.id);
      }
    }
  }, [profile]);

  // 加载可用的空间列表
  const loadSpaces = async () => {
    if (!profile) return;

    setIsLoading(true);
    try {
      // 获取所有可访问的空间
      const spaces = await getAccessibleSpaces();
      setAvailableSpaces(spaces);
    } catch (error) {
      console.error('加载空间列表失败:', error);
      // 如果加载失败，至少保证有自己的空间
      setAvailableSpaces([profile]);
    } finally {
      setIsLoading(false);
    }
  };

  // 当profile变化时重新加载空间
  useEffect(() => {
    if (profile) {
      loadSpaces();
    }
  }, [profile]);

  // 设置当前空间并保存到localStorage
  const setCurrentSpaceOwnerId = (ownerId: string | null) => {
    setCurrentSpaceOwnerIdState(ownerId);
    if (ownerId) {
      localStorage.setItem('currentSpaceOwnerId', ownerId);
    } else {
      localStorage.removeItem('currentSpaceOwnerId');
    }
  };

  return (
    <SpaceContext.Provider
      value={{
        currentSpaceOwnerId,
        setCurrentSpaceOwnerId,
        availableSpaces,
        loadSpaces,
        isLoading,
      }}
    >
      {children}
    </SpaceContext.Provider>
  );
}

export function useSpace() {
  const context = useContext(SpaceContext);
  if (context === undefined) {
    throw new Error('useSpace must be used within a SpaceProvider');
  }
  return context;
}
