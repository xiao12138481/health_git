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
  Watch,
  Settings,
  LayoutDashboard,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface NavItem {
  href?: string;
  label: string;
  icon: any;
  children?: NavItem[];
}

const navItems: NavItem[] = [
  { href: '/', label: '健康总览', icon: LayoutDashboard },
  { href: '/mindful-breathing', label: '正念呼吸训练', icon: Wind },
  {
    label: '心率监测',
    icon: Heart,
    children: [
      { href: '/heart-rate', label: '心率详情', icon: Heart },
      { href: '/stress-mood', label: '压力与情绪', icon: Activity },
    ],
  },
  {
    label: '血压监测',
    icon: Activity,
    children: [
      { href: '/blood-pressure', label: '血压详情', icon: Activity },
      { href: '/vascular-assessment', label: '血管弹性评估', icon: Activity },
    ],
  },
  { href: '/blood-oxygen', label: '血氧监测', icon: Droplets },
  { href: '/body-temperature', label: '体温监测', icon: Thermometer },
  { href: '/sleep', label: '睡眠分析', icon: Moon },
  { href: '/exercise', label: '步行追踪', icon: Footprints },
  { href: '/sport-training', label: '专项运动', icon: Activity },
  { href: '/alarms', label: '报警记录', icon: Bell },
  { href: '/devices-page', label: '设备管理', icon: Watch },
  { href: '/settings-page', label: '系统设置', icon: Settings },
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
            'w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            (isActive || hasActiveChild)
              ? 'bg-teal-600 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          )}
          style={{ paddingLeft: `${12 + depth * 16}px` }}
        >
          <div className="flex items-center gap-3">
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </div>
          <ChevronRight 
            className={cn(
              'h-4 w-4 transition-transform',
              isOpen && 'rotate-90'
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

  return (
    <Link
      key={item.href}
      href={item.href!}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
        isActive
          ? 'bg-teal-600 text-white'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      )}
      style={{ paddingLeft: `${12 + depth * 16}px` }}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  );
}

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-60 flex-col bg-slate-900 text-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-700/50 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500">
          <Activity className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold leading-tight">健康监测</h1>
          <p className="text-[10px] text-slate-400">IoT Health Monitor</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <NavLink 
            key={item.href || item.label} 
            item={item} 
            pathname={pathname} 
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-700/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-slate-600 flex items-center justify-center text-xs font-bold">
            管
          </div>
          <div>
            <p className="text-xs font-medium">系统管理员</p>
            <p className="text-[10px] text-slate-400">admin@health.io</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
