import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { supabase } from '@/db/supabase';
import type { Profile } from '@/types/types';

interface SpaceContextType {
  currentSpaceOwnerId: string | null;
  setCurrentSpaceOwnerId: (ownerId: string) => void;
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

  // 加载可用的空间列表
  const loadSpaces = async () => {
    if (!profile) return;

    setIsLoading(true);
    try {
      // 获取自己的空间
      const spaces: Profile[] = [profile];

      // 获取所有已接受的邀请（作为被邀请人）
      const { data: acceptedInvitations, error } = await supabase
        .from('invitations')
        .select('inviter_id')
        .eq('invitee_id', profile.id)
        .eq('status', 'accepted');

      if (error) {
        console.error('获取已接受的邀请失败:', error);
      } else if (acceptedInvitations && acceptedInvitations.length > 0) {
        // 获取邀请人的信息
        const inviterIds = acceptedInvitations.map((inv: any) => inv.inviter_id);
        
        const { data: inviterProfiles, error: inviterError } = await supabase
          .from('profiles')
          .select('*')
          .in('id', inviterIds);

        if (inviterError) {
          console.error('获取邀请人信息失败:', inviterError);
        } else if (inviterProfiles) {
          spaces.push(...inviterProfiles);
        }
      }

      setAvailableSpaces(spaces);

      // 如果当前空间不在可用空间列表中，切换到自己的空间
      if (currentSpaceOwnerId && !spaces.find(s => s.id === currentSpaceOwnerId)) {
        setCurrentSpaceOwnerIdState(profile.id);
        localStorage.setItem('currentSpaceOwnerId', profile.id);
      }
    } catch (error) {
      console.error('加载空间列表失败:', error);
      setAvailableSpaces([profile]);
    } finally {
      setIsLoading(false);
    }
  };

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

  // 当profile变化时重新加载空间
  useEffect(() => {
    if (profile) {
      loadSpaces();
    }
  }, [profile]);

  // 设置当前空间并保存到localStorage
  const setCurrentSpaceOwnerId = (ownerId: string) => {
    setCurrentSpaceOwnerIdState(ownerId);
    localStorage.setItem('currentSpaceOwnerId', ownerId);
    // 刷新页面以重新加载数据
    window.location.reload();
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
