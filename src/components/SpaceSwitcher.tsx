import { useSpace } from '@/contexts/SpaceContext';
import { useAuth } from '@/components/auth/AuthProvider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2 } from 'lucide-react';

export default function SpaceSwitcher() {
  const { profile } = useAuth();
  const { currentSpaceOwnerId, setCurrentSpaceOwnerId, availableSpaces, isLoading } = useSpace();

  if (isLoading || !profile || !currentSpaceOwnerId) {
    return null;
  }

  // 如果只有一个空间（自己的），不显示切换器
  if (availableSpaces.length <= 1) {
    return null;
  }

  const currentSpace = availableSpaces.find(s => s.id === currentSpaceOwnerId);

  return (
    <div className="flex items-center gap-2">
      <Building2 className="w-4 h-4 text-muted-foreground" />
      <Select
        value={currentSpaceOwnerId}
        onValueChange={setCurrentSpaceOwnerId}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue>
            <div className="flex items-center gap-2">
              <Avatar className="w-5 h-5">
                <AvatarImage src={currentSpace?.avatar_url || undefined} />
                <AvatarFallback className="text-xs">
                  {currentSpace?.nickname?.[0] || currentSpace?.username?.[0] || '?'}
                </AvatarFallback>
              </Avatar>
              <span className="truncate">
                {currentSpace?.id === profile.id
                  ? '我的空间'
                  : `${currentSpace?.nickname || currentSpace?.username}的空间`}
              </span>
            </div>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {availableSpaces.map((space) => (
            <SelectItem key={space.id} value={space.id}>
              <div className="flex items-center gap-2">
                <Avatar className="w-5 h-5">
                  <AvatarImage src={space.avatar_url || undefined} />
                  <AvatarFallback className="text-xs">
                    {space.nickname?.[0] || space.username?.[0] || '?'}
                  </AvatarFallback>
                </Avatar>
                <span>
                  {space.id === profile.id
                    ? '我的空间'
                    : `${space.nickname || space.username}的空间`}
                </span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
