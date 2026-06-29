'use client';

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
  Settings,
  LayoutDashboard,
  History,
  ChevronRight,
  LogOut,
  Watch,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useAuth } from './auth-provider';

/**
 * 用户界面侧边栏组件
 * 功能描述：
 * 1. 显示普通用户可访问的导航菜单
 * 2. 提供用户信息和登出功能
 * 3. 响应式设计，适配不同屏幕尺寸
 */
/*导航项数据结构*/
interface NavItem {
  /** 导航链接地址，可选（对于有子菜单的项可能为空） */
  href?: string;
  /** 导航标签文本 */
  label: string;
  /** 导航图标组件 */
  icon: any;
  /** 子导航项数组，用于多级菜单 */
  children?: NavItem[];
}

/**
 * 用户界面导航配置
 * 只包含管理员和用户共有的功能，移除管理员独有的功能
 */
const userNavItems: NavItem[] = [
  { href: '/user', label: '健康总览', icon: LayoutDashboard },
  { href: '/user/mindful-breathing', label: '正念呼吸训练', icon: Wind },
  {
    label: '心率监测',
    icon: Heart,
    children: [
      { href: '/user/heart-rate', label: '心率详情', icon: Heart },
      { href: '/user/stress-mood', label: '压力与情绪', icon: Activity },
    ],
  },
  {
    label: '血压监测',
    icon: Activity,
    children: [
      { href: '/user/blood-pressure', label: '血压详情', icon: Activity },
      { href: '/user/vascular-assessment', label: '血管弹性评估', icon: Activity },
    ],
  },
  { href: '/user/blood-oxygen', label: '血氧监测', icon: Droplets },
  { href: '/user/body-temperature', label: '体温监测', icon: Thermometer },
  { href: '/user/health-history', label: '历史健康数据', icon: History },
  { href: '/user/sleep', label: '睡眠分析', icon: Moon },
  { href: '/user/exercise', label: '步行追踪', icon: Footprints },
  { href: '/user/sport-training', label: '专项运动', icon: Activity },
  { href: '/user/devices', label: '设备管理', icon: Watch },
  { href: '/user/alarms', label: '报警记录', icon: Bell },
  { href: '/user/settings', label: '个人设置', icon: Settings },
];

/**
 * 导航链接组件
 * 功能：
 * - 渲染单个导航项或可折叠的导航组
 * - 处理子菜单的展开和收起状态
 * - 根据当前路径高亮激活的导航项
 * - 支持多级嵌套导航结构
 * @param {Object} props - 组件属性
 * @param {NavItem} props.item - 导航项数据
 * @param {string} props.pathname - 当前路径名
 * @param {number} props.depth - 导航深度（用于缩进）
 * @returns {JSX.Element} 导航链接组件
 */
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
              ? "bg-teal-500 text-white"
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
          ? "bg-teal-500 text-white"
          : "text-slate-300 hover:bg-slate-800 hover:text-white"
      )}
      style={{ paddingLeft: `${12 + depth * 16}px` }}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  );
}

export function UserSidebar() {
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
        {userNavItems.map((item) => (
          <NavLink 
            key={item.href || item.label} 
            item={item} 
            pathname={pathname} 
          />
        ))}
      </nav>

      {/* 用户信息和登出区域 */}
      <div className="border-t border-slate-700/50 px-4 py-3">
        <div className="mb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-teal-500 flex items-center justify-center text-xs font-bold">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div>
              <p className="text-xs font-medium">{user?.name || '用户'}</p>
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
