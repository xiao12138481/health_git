'use client';

/**
 * 管理员头部组件
 * 功能描述：
 * - 显示当前选中的人员
 * - 人员切换下拉菜单
 * - 未读报警数Badge
 * - 点击通知跳转到报警页面
 * 
 * 关联页面：
 * - 所有管理员页面
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Search, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface HeaderProps {
  persons: { id: number; name: string }[];
  currentPersonId: number;
  onPersonChange: (id: number) => void;
  alarmCount: number;
}

export function Header({ persons, currentPersonId, onPersonChange, alarmCount }: HeaderProps) {
  const router = useRouter();
  const currentPerson = persons.find((p) => p.id === currentPersonId);
  /*搜索和首屏挂载状态*/
  const [searchQuery, setSearchQuery] = useState('');
  const [mounted, setMounted] = useState(false);

  /*仅在客户端挂载后渲染完整交互头部*/
  useEffect(() => {
    setMounted(true);
  }, []);

  /*根据搜索关键字过滤可切换的监测对象*/
  const filteredPersons = persons.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /*点击通知按钮跳转到管理员报警页面*/
  const handleNotificationClick = () => {
    router.push('/admin/alarms');
  };

  if (!mounted) {
    return (
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white/80 px-6 backdrop-blur-md">
      {/* Left: Placeholder */}
      <div className="flex items-center gap-4">
        <Button variant="outline" className="gap-2" disabled>
          <div className="h-6 w-6 rounded-full bg-teal-100 flex items-center justify-center text-xs font-bold text-teal-700">
            ?
          </div>
          <span>选择监测对象</span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </div>

      {/* Right: Placeholder */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" disabled>
          <Bell className="h-5 w-5" />
        </Button>
        <div className="h-8 w-px bg-border" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
            管
          </div>
          <span className="text-sm font-medium hidden sm:inline">管理员</span>
        </div>
      </div>
    </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white/80 px-6 backdrop-blur-md">
      {/* Left: Person selector */}
      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <div className="h-6 w-6 rounded-full bg-teal-100 flex items-center justify-center text-xs font-bold text-teal-700">
                {currentPerson?.name?.[0] || '?'}
              </div>
              <span>{currentPerson?.name || '选择监测对象'}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72 p-2">
            <div className="mb-2 px-1">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="搜索用户..."
                  value={searchQuery ?? ''}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {filteredPersons.length > 0 ? (
                filteredPersons.map((p) => (
                  <DropdownMenuItem
                    key={p.id}
                    onClick={() => {
                      onPersonChange(p.id);
                      setSearchQuery('');
                    }}
                    className={p.id === currentPersonId ? 'bg-teal-50' : ''}
                  >
                    <div className="mr-2 h-6 w-6 rounded-full bg-teal-100 flex items-center justify-center text-xs font-bold text-teal-700">
                      {p.name[0]}
                    </div>
                    {p.name}
                  </DropdownMenuItem>
                ))
              ) : (
                <div className="px-3 py-4 text-center text-sm text-muted-foreground">
                  未找到匹配的用户
                </div>
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Right: Notifications */}
      <div className="flex items-center gap-3">
        <Button 
          variant="ghost" 
          size="icon" 
          className="relative cursor-pointer"
          onClick={handleNotificationClick}
        >
          <Bell className="h-5 w-5" />
          {alarmCount > 0 && (
            <Badge className="absolute -right-1 -top-1 h-5 min-w-5 rounded-full bg-red-500 px-1 text-[10px] text-white">
              {alarmCount > 99 ? '99+' : alarmCount}
            </Badge>
          )}
        </Button>
        <div className="h-8 w-px bg-border" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
            管
          </div>
          <span className="text-sm font-medium hidden sm:inline">管理员</span>
        </div>
      </div>
    </header>
  );
}
