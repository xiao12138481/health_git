'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';

/**
 * 用户类型定义
 * 描述：包含用户的基本信息和角色
 */
export interface User {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'user';
  name: string;
  personId?: number; // 仅普通用户有关联的被监测人员 ID
}

/**
 * 认证上下文类型定义
 * 描述：提供用户登录、登出、以及获取当前用户状态的功能
 */
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (userData: User) => void;
  logout: () => void;
  isAdmin: () => boolean;
  isUser: () => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

/**
 * 获取认证上下文的 Hook
 * 必须在 AuthProvider 内部使用
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/**
 * 认证提供者组件
 * 功能：
 * 1. 管理用户登录状态
 * 2. 从 localStorage 恢复用户会话
 * 3. 提供登录和登出方法
 * 4. 路由保护：未登录用户重定向到登录页
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  /*登录用户和认证加载状态*/
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /*初始化时从 localStorage 恢复登录会话*/
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('user');
      }
    }
    setIsLoading(false);
  }, []);

  /*根据登录状态和角色执行路由保护*/
  useEffect(() => {
    if (isLoading) return;

    const timer = setTimeout(() => {
      const publicPaths = ['/login'];
      const isPublicPath = publicPaths.includes(pathname);

      /*未登录用户访问受保护页面时跳回登录页*/
      if (!user && !isPublicPath) {
        router.replace('/login');
        return;
      }

      /*已登录用户访问登录页时跳回各自首页*/
      if (user && isPublicPath) {
        if (user.role === 'admin') {
          router.replace('/admin');
        } else {
          router.replace('/user');
        }
        return;
      }

      /*根据角色限制 admin 和 user 路由访问权限*/
      if (user) {
        if (pathname.startsWith('/admin') && user.role !== 'admin') {
          router.replace('/user');
          return;
        }
        if (pathname.startsWith('/user') && user.role !== 'user') {
          router.replace('/admin');
          return;
        }
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [user, pathname, isLoading, router]);

  /*写入登录态并缓存到 localStorage*/
  const login = useCallback((userData: User) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  }, []);

  /*清空登录态并跳转到登录页*/
  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('user');
    router.push('/login');
  }, [router]);

  /*判断当前登录用户是否为管理员*/
  const isAdmin = useCallback(() => {
    return user?.role === 'admin';
  }, [user]);

  /*判断当前登录用户是否为普通用户*/
  const isUser = useCallback(() => {
    return user?.role === 'user';
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        isAdmin,
        isUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
