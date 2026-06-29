'use client';

/**
 * 管理员侧边栏组件
 * 功能描述：
 * - 管理员导航菜单
 * - 13个菜单项
 * - 包含人员管理、设备管理（管理员独有）
 * - 支持菜单项展开/折叠
 * 
 * 导航顺序：
 * 1. 健康总览
 * 2. 心率监测（分组）
 * 3. 血压监测（分组）
 * 4. 血氧监测
 * 5. 体温监测
 * 6. 历史健康数据
 * 7. 睡眠分析
 * 8. 步行追踪
 * 9. 专项运动
 * 10. 报警记录
 * 11. 设备管理（管理员独有）
 * 12. 人员管理（管理员独有）
 * 13. 系统设置
 * 
 * 关联页面：
 * - 所有管理员页面
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Heart,
  Droplets,
  Thermometer,
  Moon,
  Wind,
  Footprints,
  Bell,
  Watch,
  Settings,
  LayoutDashboard,
  History,
  ChevronRight,
  LogOut,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useAuth } from './auth-provider';

/**
 * 管理员界面侧边栏组件
 * 功能描述：
 * 1. 显示管理员可访问的所有导航菜单（包括设备管理、人员管理等管理员独有功能）
 * 2. 提供管理员信息和登出功能
 * 3. 响应式设计，适配不同屏幕尺寸
 */
interface NavItem {
  href?: string;
  label: string;
  icon: any;
  children?: NavItem[];
}

/**
 * 管理员界面导航配置
 * 包含所有管理员和用户共有的功能，以及管理员独有的功能
 */
const adminNavItems: NavItem[] = [
  { href: '/admin', label: '健康总览', icon: LayoutDashboard },
  {
    label: '心率监测',
    icon: Heart,
    children: [
      { href: '/admin/heart-rate', label: '心率详情', icon: Heart },
      { href: '/admin/stress-mood', label: '压力与情绪', icon: Activity },
    ],
  },
  {
    label: '血压监测',
    icon: Activity,
    children: [
      { href: '/admin/blood-pressure', label: '血压详情', icon: Activity },
      { href: '/admin/vascular-assessment', label: '血管弹性评估', icon: Activity },
    ],
  },
  { href: '/admin/blood-oxygen', label: '血氧监测', icon: Droplets },
  { href: '/admin/body-temperature', label: '体温监测', icon: Thermometer },
  { href: '/admin/health-history', label: '历史健康数据', icon: History },
  { href: '/admin/sleep', label: '睡眠分析', icon: Moon },
  { href: '/admin/exercise', label: '步行追踪', icon: Footprints },
  { href: '/admin/sport-training', label: '专项运动', icon: Activity },
  { href: '/admin/alarms', label: '报警记录', icon: Bell },
  { href: '/admin/devices', label: '设备管理', icon: Watch }, // 管理员独有功能
  { href: '/admin/persons', label: '人员管理', icon: Users }, // 管理员独有功能
  { href: '/admin/settings', label: '系统设置', icon: Settings },
];

/*渲染单个导航项并处理子菜单展开*/
function NavLink({ 
  item, 
  pathname, 
  depth = 0 
}: { 
  item: NavItem; 
  pathname: string; 
  depth?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  
  /*判断当前导航项或子项是否处于激活状态*/
  const hasActiveChild = item.children?.some(child => pathname === child.href);
  const isActive = item.href && pathname === item.href;

  /*存在子菜单时渲染可折叠导航组*/
  if (item.children && item.children.length > 0) {
    return (
      <div className="space-y-1">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
            (isActive || hasActiveChild)
              ? "bg-teal-600 text-white"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          )}
          style={{ paddingLeft: `${12 + depth * 16}px` }}
        >
          <div className="flex items-center gap-3">
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </div>
          <ChevronRight 
            className={cn(
              "h-4 w-4 transition-transform",
              isOpen && "rotate-90"
            )} 
          />
        </button>
        {isOpen && (
          <div className="space-y-1">
            {item.children.map((child) => (
              <NavLink 
                key={child.href || child.label} 
                item={child} 
                pathname={pathname} 
                depth={depth + 1} 
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  /*渲染普通导航链接*/
  return (
    <Link
      key={item.href}
      href={item.href!}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        isActive
          ? "bg-teal-600 text-white"
          : "text-slate-300 hover:bg-slate-800 hover:text-white"
      )}
      style={{ paddingLeft: `${12 + depth * 16}px` }}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-60 flex-col bg-slate-900 text-white">
      {/* Logo 区域 */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-700/50 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500">
          <Activity className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold leading-tight">健康监测</h1>
          <p className="text-[10px] text-slate-400">IoT Health Monitor</p>
        </div>
      </div>

      {/* 导航菜单区域 */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {adminNavItems.map((item) => (
          <NavLink 
            key={item.href || item.label} 
            item={item} 
            pathname={pathname} 
          />
        ))}
      </nav>

      {/* 管理员信息和登出区域 */}
      <div className="border-t border-slate-700/50 px-4 py-3">
        <div className="mb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-slate-600 flex items-center justify-center text-xs font-bold">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div>
              <p className="text-xs font-medium">{user?.name || '管理员'}</p>
              <p className="text-[10px] text-slate-400">{user?.email || ''}</p>
            </div>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4" />
          退出登录
        </button>
      </div>
    </aside>
  );
}
