'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AlertTriangle, BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from './auth-provider';

interface Person {
  id: number;
  name: string;
  age: number;
  gender: string;
  phone: string;
  emergency_contact: string;
  emergency_phone: string;
  avatar_url: string | null;
  status: string;
  account_username?: string;
  account_password?: string;
}

interface AppContextType {
  persons: Person[];
  currentPersonId: number;
  setCurrentPersonId: (id: number) => void;
  alarmCount: number;
  setAlarmCount: (count: number) => void;
  isLoading: boolean;
  isSeeded: boolean;
  canSwitchPersons: boolean; // 是否允许切换人员（仅管理员允许）
  currentPerson: Person | null; // 当前选中的人员详情
}

interface AlarmNotificationRecord {
  id: number;
  alarm_type: string;
  alarm_level: string;
  message: string;
  created_at: string;
  is_acknowledged: boolean;
}

interface AlarmNotificationGroupItem {
  alarmType: string;
  label: string;
  count: number;
  level: string;
}

interface AlarmNotificationSummary {
  latestAlarm: AlarmNotificationRecord;
  alarms: AlarmNotificationRecord[];
  mergedItems: AlarmNotificationGroupItem[];
  total: number;
  hasCritical: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

const alarmTypeLabels: Record<string, string> = {
  heart_rate_high: '心率过高',
  heart_rate_low: '心率过低',
  blood_oxygen_low: '血氧过低',
  fever: '体温偏高',
  systolic_bp_high: '收缩压过高',
  systolic_bp_low: '收缩压过低',
  diastolic_bp_high: '舒张压过高',
  diastolic_bp_low: '舒张压过低',
};

const alarmLevelLabels: Record<string, string> = {
  critical: '紧急',
  warning: '警告',
};

const alarmLevelClassNames: Record<string, string> = {
  critical: 'bg-red-50 text-red-700 border-red-200',
  warning: 'bg-orange-50 text-orange-700 border-orange-200',
};

function buildAlarmKey(alarm: AlarmNotificationRecord) {
  /*生成报警记录的唯一标识键*/
  return `${alarm.id}-${alarm.alarm_type}-${alarm.created_at}`;
}

function buildAlarmSummary(records: AlarmNotificationRecord[]) {
  /*按报警类型合并多条报警并生成摘要*/
  const mergedMap = new Map<string, AlarmNotificationGroupItem>();

  for (const record of records) {
    const current = mergedMap.get(record.alarm_type);
    const nextLevel =
      current?.level === 'critical' || record.alarm_level === 'critical'
        ? 'critical'
        : record.alarm_level;

    mergedMap.set(record.alarm_type, {
      alarmType: record.alarm_type,
      label: alarmTypeLabels[record.alarm_type] || record.alarm_type,
      count: (current?.count || 0) + 1,
      level: nextLevel,
    });
  }

  const mergedItems = Array.from(mergedMap.values()).sort((a, b) => {
    if (a.level !== b.level) {
      return a.level === 'critical' ? -1 : 1;
    }
    return b.count - a.count;
  });

  return {
    latestAlarm: records[0],
    alarms: records,
    mergedItems,
    total: records.length,
    hasCritical: records.some((record) => record.alarm_level === 'critical'),
  } satisfies AlarmNotificationSummary;
}

function formatSummaryText(summary: AlarmNotificationSummary) {
  /*把报警摘要转换成简短通知文案*/
  if (summary.total === 1) {
    return `${summary.mergedItems[0]?.label || '健康报警'} 1 条`;
  }

  const mergedText = summary.mergedItems
    .slice(0, 2)
    .map((item) => `${item.label}${item.count > 1 ? ` ${item.count} 条` : ''}`)
    .join('、');

  return mergedText || `${summary.total} 条健康报警`;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  /*全局人员、报警和初始化状态*/
  const [persons, setPersons] = useState<Person[]>([]);
  const [currentPersonId, setCurrentPersonId] = useState<number>(1);
  const [alarmCount, setAlarmCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeded, setIsSeeded] = useState(false);
  const [alarmSummary, setAlarmSummary] = useState<AlarmNotificationSummary | null>(null);
  const [isAlarmDialogOpen, setIsAlarmDialogOpen] = useState(false);
  const latestAlarmKeyRef = useRef<string | null>(null);
  const hasInitializedAlarmRef = useRef(false);
  const notificationRef = useRef<Notification | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  /*根据登录角色初始化当前人员编号*/
  useEffect(() => {
    if (!user || authLoading) return;

    if (user.role === 'user' && user.personId) {
      setCurrentPersonId(user.personId);
    }
  }, [user, authLoading]);

  /*切换人员或用户后重置报警弹窗状态*/
  useEffect(() => {
    latestAlarmKeyRef.current = null;
    hasInitializedAlarmRef.current = false;
    setAlarmSummary(null);
    setIsAlarmDialogOpen(false);
  }, [currentPersonId, user?.id]);

  /*组件卸载时关闭浏览器通知对象*/
  useEffect(() => {
    return () => {
      notificationRef.current?.close();
    };
  }, []);

  /*用户端首次进入时主动申请浏览器通知权限*/
  useEffect(() => {
    if (user?.role !== 'user') return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (window.Notification.permission !== 'default') return;

    void window.Notification.requestPermission().catch(() => {
      // Ignore permission request failures.
    });
  }, [user?.role]);

  /*应用首次挂载时初始化演示数据*/
  useEffect(() => {
    async function seed() {
      try {
        const res = await fetch('/api/seed', { method: 'POST' });
        await res.json();
        setIsSeeded(true);
      } catch {
        setIsSeeded(true);
      }
    }
    seed();
  }, []);

  /*初始化完成后加载人员列表*/
  useEffect(() => {
    if (!isSeeded) return;

    async function loadPersons() {
      try {
        const res = await fetch('/api/persons');
        const data = await res.json();
        if (data.persons && data.persons.length > 0) {
          setPersons(data.persons);
          if (!user || user.role === 'admin') {
            setCurrentPersonId(data.persons[0].id);
          }
        }
      } catch {
        /*忽略加载失败，避免阻塞页面渲染*/
      } finally {
        setIsLoading(false);
      }
    }
    loadPersons();
  }, [isSeeded, user]);

  /*轮询当前人员的未确认报警数量和最新报警摘要*/
  useEffect(() => {
    if (!currentPersonId || authLoading) return;

    async function loadAlarmState() {
      try {
        const res = await fetch(`/api/alarm-records?person_id=${currentPersonId}&acknowledged=false&page_size=20`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        setAlarmCount(data.total || 0);

        if (user?.role !== 'user') {
          return;
        }

        const records = Array.isArray(data.records) ? (data.records as AlarmNotificationRecord[]) : [];
        const newestAlarm = records[0];
        const newestAlarmKey = newestAlarm ? buildAlarmKey(newestAlarm) : null;

        if (!hasInitializedAlarmRef.current) {
          latestAlarmKeyRef.current = newestAlarmKey;
          hasInitializedAlarmRef.current = true;
          return;
        }

        if (!newestAlarmKey) {
          latestAlarmKeyRef.current = null;
          return;
        }

        const newRecords: AlarmNotificationRecord[] = [];
        for (const record of records) {
          if (latestAlarmKeyRef.current && buildAlarmKey(record) === latestAlarmKeyRef.current) {
            break;
          }
          newRecords.push(record);
        }

        if (newRecords.length > 0) {
          latestAlarmKeyRef.current = buildAlarmKey(newRecords[0]);
          setAlarmSummary(buildAlarmSummary(newRecords));

          /*用户不在报警页时自动弹出提醒*/
          if (!pathname.startsWith('/user/alarms')) {
            setIsAlarmDialogOpen(true);
          }
        }
      } catch {
        // Silently handle
      }
    }

    void loadAlarmState();
    const timer = setInterval(() => {
      void loadAlarmState();
    }, 5000);

    return () => clearInterval(timer);
  }, [authLoading, currentPersonId, pathname, user?.role]);

  /*仅允许管理员切换当前查看人员*/
  const handlePersonChange = useCallback((id: number) => {
    if (user?.role === 'admin') {
      setCurrentPersonId(id);
    }
  }, [user]);

  /*计算当前选中的人员详情和是否允许切换人员*/
  const currentPerson = persons.find(p => p.id === currentPersonId) || null;
  const canSwitchPersons = user?.role === 'admin';

  /*关闭提醒弹窗并跳转到报警页*/
  const handleViewAlarms = useCallback(() => {
    setIsAlarmDialogOpen(false);
    router.push('/user/alarms');
  }, [router]);

  /*播放不同级别的报警提示音*/
  const playAlarmSound = useCallback(async (isCritical: boolean) => {
    if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return;

    try {
      const context = audioContextRef.current ?? new window.AudioContext();
      audioContextRef.current = context;

      if (context.state === 'suspended') {
        await context.resume();
      }

      /*在指定时间调度单个提示音片段*/
      const scheduleTone = (startAt: number, duration: number, frequency: number, volume: number) => {
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, startAt);
        gainNode.gain.setValueAtTime(0.0001, startAt);
        gainNode.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

        oscillator.connect(gainNode);
        gainNode.connect(context.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + duration + 0.02);
      };

      const now = context.currentTime + 0.02;
      if (isCritical) {
        scheduleTone(now, 0.18, 880, 0.16);
        scheduleTone(now + 0.28, 0.18, 988, 0.16);
        scheduleTone(now + 0.56, 0.24, 784, 0.18);
      } else {
        scheduleTone(now, 0.16, 784, 0.1);
      }
    } catch {
      /*忽略浏览器自动播放策略导致的失败*/
    }
  }, []);

  /*弹出浏览器桌面通知提醒*/
  const showBrowserNotification = useCallback((summary: AlarmNotificationSummary) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (window.Notification.permission !== 'granted') return;

    notificationRef.current?.close();

    const notification = new window.Notification(summary.hasCritical ? '紧急健康报警' : '健康报警提醒', {
      body:
        summary.total === 1
          ? summary.latestAlarm.message
          : `${formatSummaryText(summary)}，请及时处理。`,
      tag: 'user-health-alarm',
      requireInteraction: summary.hasCritical,
    });

    notification.onclick = () => {
      window.focus();
      router.push('/user/alarms');
      notification.close();
    };

    notificationRef.current = notification;
  }, [router]);

  /*收到新的报警摘要后播放声音并弹出桌面通知*/
  useEffect(() => {
    if (!alarmSummary || user?.role !== 'user') return;

    void playAlarmSound(alarmSummary.hasCritical);
    showBrowserNotification(alarmSummary);
  }, [alarmSummary, playAlarmSound, showBrowserNotification, user?.role]);

  /*生成报警弹窗展示所需的标题和文案*/
  const latestAlarmLevelText = alarmSummary
    ? alarmLevelLabels[alarmSummary.latestAlarm.alarm_level] || alarmSummary.latestAlarm.alarm_level
    : '';
  const latestAlarmLevelClassName = alarmSummary
    ? alarmLevelClassNames[alarmSummary.latestAlarm.alarm_level] || 'bg-slate-50 text-slate-700 border-slate-200'
    : 'bg-slate-50 text-slate-700 border-slate-200';
  const isCriticalAlarm = alarmSummary?.hasCritical ?? false;
  const mergedAlarmItems = alarmSummary?.mergedItems ?? [];
  const summaryTitle = alarmSummary
    ? alarmSummary.total > 1
      ? `收到 ${alarmSummary.total} 条新报警`
      : '收到 1 条新报警'
    : '收到新报警';
  const summaryDescription = alarmSummary
    ? isCriticalAlarm
      ? '检测到紧急报警，系统已为您触发强提醒，请立即查看。'
      : `${currentPerson?.name || '当前用户'} 有新的未处理报警，请及时查看。`
    : '';
  const summaryTimeText = useMemo(() => {
    if (!alarmSummary) return '';
    return new Date(alarmSummary.latestAlarm.created_at).toLocaleString('zh-CN');
  }, [alarmSummary]);

  return (
    <AppContext.Provider
      value={{
        persons,
        currentPersonId,
        setCurrentPersonId: handlePersonChange,
        alarmCount,
        setAlarmCount,
        isLoading,
        isSeeded,
        canSwitchPersons,
        currentPerson,
      }}
    >
      {children}
      {user?.role === 'user' && alarmSummary && (
        <Dialog open={isAlarmDialogOpen} onOpenChange={setIsAlarmDialogOpen}>
          <DialogContent
            className={`sm:max-w-md ${isCriticalAlarm ? 'border-red-300 shadow-red-200/70' : ''}`}
            showCloseButton={false}
            onInteractOutside={(event) => {
              if (isCriticalAlarm) {
                event.preventDefault();
              }
            }}
            onEscapeKeyDown={(event) => {
              if (isCriticalAlarm) {
                event.preventDefault();
              }
            }}
          >
            <DialogHeader>
              <div className="mb-2 flex items-center gap-3">
                <div className={`flex h-11 w-11 items-center justify-center rounded-full ${isCriticalAlarm ? 'bg-red-600 text-white' : 'bg-red-100 text-red-600'}`}>
                  <BellRing className={`h-5 w-5 ${isCriticalAlarm ? 'animate-pulse' : ''}`} />
                </div>
                <div>
                  <DialogTitle className="flex items-center gap-2">
                    {summaryTitle}
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${latestAlarmLevelClassName}`}>
                      {latestAlarmLevelText}
                    </span>
                  </DialogTitle>
                  <DialogDescription>{summaryDescription}</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className={`space-y-3 rounded-lg border p-4 ${isCriticalAlarm ? 'border-red-200 bg-red-50' : 'border-red-100 bg-red-50/60'}`}>
              <div className="flex items-start gap-2 text-sm text-slate-700">
                <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${isCriticalAlarm ? 'text-red-600' : 'text-red-500'}`} />
                <div className="space-y-1">
                  <div className="font-medium text-slate-900">
                    最新报警：{alarmTypeLabels[alarmSummary.latestAlarm.alarm_type] || alarmSummary.latestAlarm.alarm_type}
                  </div>
                  <div>{alarmSummary.latestAlarm.message}</div>
                </div>
              </div>
              <div className="space-y-2">
                {mergedAlarmItems.map((item) => (
                  <div key={item.alarmType} className="flex items-center justify-between rounded-md border border-white/80 bg-white/80 px-3 py-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">{item.label}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-xs ${alarmLevelClassNames[item.level] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                        {alarmLevelLabels[item.level] || item.level}
                      </span>
                    </div>
                    <span className="text-slate-500">x {item.count}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs text-slate-500">
                触发时间：{summaryTimeText}
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAlarmDialogOpen(false)}>
                {isCriticalAlarm ? '暂不处理' : '稍后处理'}
              </Button>
              <Button className="bg-red-600 hover:bg-red-700" onClick={handleViewAlarms}>
                {isCriticalAlarm ? '立即查看报警' : '查看报警记录'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </AppContext.Provider>
  );
}
