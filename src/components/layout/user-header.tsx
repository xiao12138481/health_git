'use client';

import { Bell, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from './app-provider';
import { useAuth } from './auth-provider';
import { useRouter } from 'next/navigation';

/**
 * 用户界面头部组件
 * 功能描述：
 * 1. 显示用户信息和欢迎语
 * 2. 显示报警数量通知
 * 3. 点击报警按钮跳转到报警记录页面
 * 4. 简化版的头部，不需要人员切换功能
 */
/*用户头部组件属性*/
interface UserHeaderProps {
  /** 报警数量，可选，优先使用传入的值 */
  alarmCount?: number;
}

export function UserHeader({ alarmCount: propAlarmCount }: UserHeaderProps) {
  const { alarmCount: contextAlarmCount, currentPerson } = useApp();
  const { user } = useAuth();
  const router = useRouter();
  
  /*优先使用传入的报警数量，否则退回全局上下文*/
  const alarmCount = propAlarmCount ?? contextAlarmCount;
  /*优先显示当前人员姓名，否则显示登录用户名*/
  const displayName = currentPerson?.name || user?.name || '用户';

  /*点击通知按钮跳转到用户报警页*/
  const handleNotificationClick = () => {
    router.push('/user/alarms');
  };

  return (
    <header className="border-b border-slate-200 bg-white px-6 py-4">
      <div className="flex items-center justify-between">
        {/* 左侧：欢迎信息 */}
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            欢迎，{displayName}
          </h1>
          <p className="text-sm text-slate-500">
            查看您的健康数据和监测报告
          </p>
        </div>

        {/* 右侧：报警通知和用户头像 */}
        <div className="flex items-center gap-4">
          {/* 报警通知 - 点击跳转到报警记录页面 */}
          <div className="relative">
            <Button 
              variant="ghost" 
              size="icon" 
              className="relative hover:bg-red-50 cursor-pointer"
              onClick={handleNotificationClick}
            >
              <Bell className="h-5 w-5 text-slate-600" />
              {alarmCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-medium text-white">
                  {alarmCount}
                </span>
              )}
            </Button>
          </div>

          {/* 用户头像 */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-teal-500 flex items-center justify-center">
              <User className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
