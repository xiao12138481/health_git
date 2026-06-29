'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Flame, Footprints, Route, Target, Timer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface HealthRecord {
  steps: number | null;
  recorded_at: string;
}

interface WalkingSummaryProps {
  personId?: number | null;
}

export function WalkingSummary({ personId }: WalkingSummaryProps) {
  /*步数记录、目标和加载状态*/
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [goal, setGoal] = useState(8000);
  const [loading, setLoading] = useState(true);

  /*加载最近 30 天步数记录和步数目标*/
  useEffect(() => {
    async function loadData() {
      if (!personId) {
        setRecords([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - 29);
        start.setHours(0, 0, 0, 0);

        const [recordsResponse, thresholdResponse] = await Promise.all([
          fetch(
            `/api/health-records?person_id=${personId}&type=steps&start=${start.toISOString()}&end=${end.toISOString()}&limit=3000`,
            { cache: 'no-store' }
          ),
          fetch(`/api/thresholds?person_id=${personId}`, { cache: 'no-store' }),
        ]);

        const recordsJson = await recordsResponse.json();
        const thresholdJson = await thresholdResponse.json();

        setRecords(Array.isArray(recordsJson.records) ? recordsJson.records : []);
        setGoal(thresholdJson?.threshold?.steps_goal || 8000);
      } catch {
        setRecords([]);
        setGoal(8000);
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, [personId]);

  /*按日期汇总最近 7 天每日步数*/
  const recentDailyData = useMemo(() => {
    const dayMap = new Map<string, number>();
    const dayLabels = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      dayMap.set(date.toISOString().split('T')[0], 0);
    }

    for (const record of records) {
      const key = new Date(record.recorded_at).toISOString().split('T')[0];
      if (dayMap.has(key)) {
        dayMap.set(key, (dayMap.get(key) || 0) + (record.steps || 0));
      }
    }

    return Array.from(dayMap.entries()).map(([date, steps]) => {
      const currentDate = new Date(date);
      return {
        day: dayLabels[currentDate.getDay()],
        steps,
        goal,
      };
    });
  }, [goal, records]);

  /*按小时汇总今日步数分布*/
  const hourlyData = useMemo(() => {
    const todayHourly: Record<number, number> = {};
    const todayString = new Date().toISOString().split('T')[0];

    for (const record of records) {
      const recordDate = new Date(record.recorded_at).toISOString().split('T')[0];
      if (recordDate === todayString) {
        const hour = new Date(record.recorded_at).getHours();
        todayHourly[hour] = (todayHourly[hour] || 0) + (record.steps || 0);
      }
    }

    return Array.from({ length: 24 }, (_, hour) => ({
      hour: `${hour}:00`,
      steps: todayHourly[hour] || 0,
    }));
  }, [records]);

  const todaySteps = recentDailyData[recentDailyData.length - 1]?.steps || 0;
  const todayCalories = Math.round(todaySteps * 0.04);
  const todayDistance = Number(((todaySteps * 0.7) / 1000).toFixed(1));
  const todayActiveMin = Math.round(todaySteps / 100);
  const progress = Math.min(100, Math.round((todaySteps / goal) * 100));
  const weekAverage = recentDailyData.length > 0
    ? Math.round(recentDailyData.reduce((sum, item) => sum + item.steps, 0) / recentDailyData.length)
    : 0;
  const reachedDays = recentDailyData.filter((item) => item.steps >= item.goal).length;

  if (!personId) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          当前未选择监测对象，暂时无法查看步行追踪数据。
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Footprints className="h-4 w-4 text-emerald-600" />
              今日步数
            </div>
            <div className="mt-3 flex items-end gap-2">
              <span className="text-3xl font-bold text-emerald-700">{todaySteps.toLocaleString()}</span>
              <span className="pb-1 text-sm text-muted-foreground">步</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">目标 {goal.toLocaleString()} 步</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Flame className="h-4 w-4 text-orange-600" />
              卡路里
            </div>
            <div className="mt-3 flex items-end gap-2">
              <span className="text-3xl font-bold text-orange-600">{todayCalories}</span>
              <span className="pb-1 text-sm text-muted-foreground">kcal</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">按步数估算</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Route className="h-4 w-4 text-sky-600" />
              行走距离
            </div>
            <div className="mt-3 flex items-end gap-2">
              <span className="text-3xl font-bold text-sky-600">{todayDistance.toFixed(1)}</span>
              <span className="pb-1 text-sm text-muted-foreground">km</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">按步幅估算</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Timer className="h-4 w-4 text-violet-600" />
              活跃时长
            </div>
            <div className="mt-3 flex items-end gap-2">
              <span className="text-3xl font-bold text-violet-600">{todayActiveMin}</span>
              <span className="pb-1 text-sm text-muted-foreground">分钟</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">按步数估算</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-emerald-600" />
              今日步行进度
            </CardTitle>
            <CardDescription>围绕步数目标追踪今日完成情况</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="h-4 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-muted-foreground">完成率</p>
                  <p className="mt-2 text-2xl font-bold text-emerald-700">{progress}%</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-muted-foreground">还差步数</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{Math.max(0, goal - todaySteps).toLocaleString()}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-muted-foreground">近 7 天平均</p>
                  <p className="mt-2 text-2xl font-bold text-sky-700">{weekAverage.toLocaleString()}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-muted-foreground">达标天数</p>
                  <p className="mt-2 text-2xl font-bold text-violet-700">{reachedDays}/7</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">今日步数分布</CardTitle>
            <CardDescription>按小时查看今天的步数变化</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {loading ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">加载中...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#94a3b8' }} interval={2} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickCount={4} />
                    <Tooltip formatter={(value: number) => [`${value} 步`, '步数']} />
                    <Bar dataKey="steps" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">近 7 天步数统计</CardTitle>
          <CardDescription>保留原来的步行/步数视角，单独作为一个页面使用</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">加载中...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={recentDailyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickCount={4} />
                  <Tooltip formatter={(value: number) => [`${value.toLocaleString()} 步`, '步数']} />
                  <Bar dataKey="steps" radius={[4, 4, 0, 0]}>
                    {recentDailyData.map((entry, index) => (
                      <Cell key={`${entry.day}-${index}`} fill={entry.steps >= entry.goal ? '#10b981' : '#94a3b8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
