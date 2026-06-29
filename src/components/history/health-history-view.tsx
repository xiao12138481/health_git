'use client';

import { useEffect, useMemo, useState } from 'react';
import { Header } from '@/components/layout/header';
import { UserHeader } from '@/components/layout/user-header';
import { useApp } from '@/components/layout/app-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  Download,
  Droplets,
  FileText,
  Footprints,
  Heart,
  type LucideIcon,
  Thermometer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type ViewMode = 'admin' | 'user';
type MetricKey = 'heart_rate' | 'blood_oxygen' | 'blood_pressure' | 'body_temp' | 'steps';
type Granularity = 'raw' | 'hour' | 'day';
type DatePreset = '24h' | '7d' | '30d' | 'custom';
type StatusFilter = 'all' | 'normal' | 'abnormal';

interface HistoryThreshold {
  heart_rate_min: number;
  heart_rate_max: number;
  blood_oxygen_min: number;
  blood_oxygen_max: number;
  body_temp_min: number;
  body_temp_max: number;
  steps_goal: number;
  sleep_goal_min: number;
  systolic_bp_max: number;
  systolic_bp_min: number;
  diastolic_bp_max: number;
  diastolic_bp_min: number;
}

interface RelatedAlarm {
  id: number;
  type: string;
  label: string;
  level: string;
  message: string;
  createdAt: string;
}

interface TrendPoint {
  key: string;
  label: string;
  fullLabel: string;
  recordedAt: string;
  value: number | null;
  secondaryValue: number | null;
  abnormal?: boolean;
  alarmRelated?: boolean;
}

interface HistoryRecordItem {
  id: number;
  recordedAt: string;
  deviceId: number | null;
  value: number | null;
  secondaryValue: number | null;
  displayValue: string;
  abnormal: boolean;
  abnormalReasons: string[];
  alarmRelated: boolean;
  relatedAlarms: RelatedAlarm[];
}

interface HistorySummary {
  recordCount: number;
  abnormalCount: number;
  alarmRelatedCount: number;
  latestAt: string | null;
  latestValue: number | null;
  latestSecondaryValue: number | null;
  averageValue: number | null;
  averageSecondaryValue: number | null;
  maxValue: number | null;
  maxSecondaryValue: number | null;
  minValue: number | null;
  minSecondaryValue: number | null;
  totalValue: number | null;
}

interface HistoryResponse {
  person: {
    id: number;
    name: string;
  };
  metric: MetricKey;
  granularity: Granularity;
  filters: {
    status: StatusFilter;
    alarmRelatedOnly: boolean;
  };
  threshold: HistoryThreshold;
  summary: HistorySummary;
  trend: TrendPoint[];
  records: HistoryRecordItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

interface SummaryCardItem {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  colorClass: string;
}

const metricConfigs: Record<MetricKey, { label: string; unit: string; icon: LucideIcon; color: string }> = {
  heart_rate: { label: '心率', unit: 'bpm', icon: Heart, color: '#ef4444' },
  blood_oxygen: { label: '血氧', unit: '%', icon: Droplets, color: '#3b82f6' },
  blood_pressure: { label: '血压', unit: 'mmHg', icon: Activity, color: '#8b5cf6' },
  body_temp: { label: '体温', unit: '°C', icon: Thermometer, color: '#f97316' },
  steps: { label: '步数', unit: '步', icon: Footprints, color: '#22c55e' },
};
/*日期格式化函数*/
function formatDateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateRangeByPreset(preset: Exclude<DatePreset, 'custom'>) {
  /*根据预设时间范围计算起止日期*/
  const end = new Date();
  const start = new Date();

  if (preset === '24h') {
    start.setDate(start.getDate() - 1);
  } else if (preset === '7d') {
    start.setDate(start.getDate() - 7);
  } else {
    start.setDate(start.getDate() - 30);
  }

  return {
    startDate: formatDateInput(start),
    endDate: formatDateInput(end),
  };
}

function formatMetricValue(metric: MetricKey, value: number | null, secondaryValue?: number | null) {
  /*把不同指标格式化成可显示的文本*/
  if (value === null || value === undefined) {
    return '--';
  }

  if (metric === 'blood_pressure') {
    return `${value}/${secondaryValue ?? '--'}`;
  }

  if (metric === 'body_temp') {
    return `${value.toFixed(1)}`;
  }

  return String(value);
}

function getMetricReferenceBadges(metric: MetricKey, threshold: HistoryThreshold) {
  /*根据指标类型生成参考阈值标签*/
  if (metric === 'heart_rate') {
    return [`下限 ${threshold.heart_rate_min} bpm`, `上限 ${threshold.heart_rate_max} bpm`];
  }

  if (metric === 'blood_oxygen') {
    return [`下限 ${threshold.blood_oxygen_min}%`];
  }

  if (metric === 'body_temp') {
    return [`下限 ${threshold.body_temp_min}°C`, `上限 ${threshold.body_temp_max}°C`];
  }

  if (metric === 'blood_pressure') {
    return [
      `收缩压 ${threshold.systolic_bp_min}-${threshold.systolic_bp_max} mmHg`,
      `舒张压 ${threshold.diastolic_bp_min}-${threshold.diastolic_bp_max} mmHg`,
    ];
  }

  return [`目标 ${threshold.steps_goal} 步/天`];
}

function buildSummaryCards(metric: MetricKey, summary: HistorySummary): SummaryCardItem[] {
  /*把后端摘要数据转换成页面顶部卡片数据*/
  if (metric === 'blood_pressure') {
    return [
      {
        label: '最新血压',
        value: formatMetricValue(metric, summary.latestValue, summary.latestSecondaryValue),
        hint: '收缩压 / 舒张压',
        icon: Activity,
        colorClass: 'text-purple-600',
      },
      {
        label: '平均血压',
        value: formatMetricValue(metric, summary.averageValue, summary.averageSecondaryValue),
        hint: '当前筛选时间范围',
        icon: TrendingUp,
        colorClass: 'text-blue-600',
      },
      {
        label: '最高收缩压',
        value: formatMetricValue('heart_rate', summary.maxValue),
        hint: '峰值收缩压',
        icon: TrendingUp,
        colorClass: 'text-red-600',
      },
      {
        label: '最低收缩压',
        value: formatMetricValue('heart_rate', summary.minValue),
        hint: '最低收缩压',
        icon: TrendingDown,
        colorClass: 'text-emerald-600',
      },
    ];
  }

  if (metric === 'steps') {
    return [
      {
        label: '累计步数',
        value: formatMetricValue(metric, summary.totalValue),
        hint: '当前筛选范围总计',
        icon: Footprints,
        colorClass: 'text-green-600',
      },
      {
        label: '最新步数',
        value: formatMetricValue(metric, summary.latestValue),
        hint: '最近一次上报',
        icon: TrendingUp,
        colorClass: 'text-teal-600',
      },
      {
        label: '平均步数',
        value: formatMetricValue(metric, summary.averageValue),
        hint: '按单条记录平均',
        icon: Activity,
        colorClass: 'text-blue-600',
      },
      {
        label: '最高步数',
        value: formatMetricValue(metric, summary.maxValue),
        hint: '单条最高记录',
        icon: TrendingUp,
        colorClass: 'text-orange-600',
      },
    ];
  }

  return [
    {
      label: '最新数值',
      value: formatMetricValue(metric, summary.latestValue),
      hint: '最近一次上报',
      icon: metricConfigs[metric].icon,
      colorClass: 'text-slate-900',
    },
    {
      label: '平均数值',
      value: formatMetricValue(metric, summary.averageValue),
      hint: '当前筛选时间范围',
      icon: TrendingUp,
      colorClass: 'text-blue-600',
    },
    {
      label: '最高数值',
      value: formatMetricValue(metric, summary.maxValue),
      hint: '峰值记录',
      icon: TrendingUp,
      colorClass: 'text-red-600',
    },
    {
      label: '最低数值',
      value: formatMetricValue(metric, summary.minValue),
      hint: '最低记录',
      icon: TrendingDown,
      colorClass: 'text-emerald-600',
    },
  ];
}

function downloadFile(content: string, fileName: string, mimeType: string) {
  /*生成浏览器下载链接并导出文件*/
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string) {
  /*转义 CSV 单元格中的特殊字符*/
  const normalized = String(value ?? '');
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function buildHistoryQuery(params: {
  personId: number;
  metric: MetricKey;
  granularity: Granularity;
  startDate: string;
  endDate: string;
  page: number;
  pageSize: number;
  status: StatusFilter;
  alarmRelatedOnly: boolean;
}) {
  /*拼接健康历史接口查询参数*/
  return new URLSearchParams({
    person_id: String(params.personId),
    metric: params.metric,
    granularity: params.granularity,
    start_date: params.startDate,
    end_date: params.endDate,
    page: String(params.page),
    page_size: String(params.pageSize),
    status: params.status,
    alarm_related: String(params.alarmRelatedOnly),
  });
}

async function parseJsonResponse<T>(response: Response, fallbackMessage: string): Promise<T> {
  /*安全解析接口响应并识别异常 HTML 返回*/
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    return response.json() as Promise<T>;
  }

  const rawText = await response.text();
  const normalizedText = rawText.trim();
  const shortText = normalizedText.slice(0, 160);

  if (shortText.startsWith('<!DOCTYPE') || shortText.startsWith('<html')) {
    throw new Error(`${fallbackMessage}：接口返回了页面内容，可能是路由异常或服务端报错`);
  }

  throw new Error(shortText || fallbackMessage);
}

function TrendChart({
  metric,
  trend,
  threshold,
}: {
  metric: MetricKey;
  trend: TrendPoint[];
  threshold: HistoryThreshold;
}) {
  /*按指标类型渲染对应的趋势图表*/
  if (metric === 'steps') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" minTickGap={24} />
          <YAxis />
          <Tooltip
            formatter={(value: number) => [`${value} 步`, '步数']}
            labelFormatter={(label, payload) => {
              const point = payload?.[0]?.payload as TrendPoint | undefined;
              return point?.fullLabel ?? label;
            }}
          />
          <Legend />
          <ReferenceLine y={threshold.steps_goal} stroke="#22c55e" strokeDasharray="6 3" label={{ value: '步数目标', position: 'right' }} />
          <Bar dataKey="value" name="步数" fill="#22c55e" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (metric === 'blood_pressure') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" minTickGap={24} />
          <YAxis />
          <Tooltip
            formatter={(value: number, name: string) => [
              `${value} mmHg`,
              name === 'value' ? '收缩压' : '舒张压',
            ]}
          />
          <Legend />
          <ReferenceLine y={threshold.systolic_bp_max} stroke="#ef4444" strokeDasharray="6 3" label={{ value: '收缩压上限', position: 'right' }} />
          <ReferenceLine y={threshold.systolic_bp_min} stroke="#f97316" strokeDasharray="6 3" label={{ value: '收缩压下限', position: 'right' }} />
          <ReferenceLine y={threshold.diastolic_bp_max} stroke="#8b5cf6" strokeDasharray="4 4" />
          <ReferenceLine y={threshold.diastolic_bp_min} stroke="#6366f1" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="value" name="收缩压" stroke="#8b5cf6" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
          <Line type="monotone" dataKey="secondaryValue" name="舒张压" stroke="#3b82f6" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  const stroke = metricConfigs[metric].color;
  const lowerLine =
    metric === 'heart_rate'
      ? threshold.heart_rate_min
      : metric === 'blood_oxygen'
        ? threshold.blood_oxygen_min
        : threshold.body_temp_min;
  const upperLine =
    metric === 'heart_rate'
      ? threshold.heart_rate_max
      : metric === 'blood_oxygen'
        ? null
        : threshold.body_temp_max;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={trend}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="label" minTickGap={24} />
        <YAxis />
        <Tooltip
          formatter={(value: number) => [`${value} ${metricConfigs[metric].unit}`, metricConfigs[metric].label]}
          labelFormatter={(label, payload) => {
            const point = payload?.[0]?.payload as TrendPoint | undefined;
            return point?.fullLabel ?? label;
          }}
        />
        <Legend />
        <ReferenceLine y={lowerLine} stroke="#f97316" strokeDasharray="6 3" label={{ value: '参考下限', position: 'right' }} />
        {upperLine !== null && (
          <ReferenceLine y={upperLine} stroke="#ef4444" strokeDasharray="6 3" label={{ value: '参考上限', position: 'right' }} />
        )}
        <Line type="monotone" dataKey="value" name={metricConfigs[metric].label} stroke={stroke} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function HealthHistoryView({ mode }: { mode: ViewMode }) {
  const { persons, currentPersonId, setCurrentPersonId, alarmCount } = useApp();
  /*页面筛选、分页和数据状态*/
  const [metric, setMetric] = useState<MetricKey>('heart_rate');
  const [granularity, setGranularity] = useState<Granularity>('day');
  const [datePreset, setDatePreset] = useState<DatePreset>('7d');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [alarmRelatedOnly, setAlarmRelatedOnly] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'csv' | 'txt' | null>(null);
  const [error, setError] = useState('');
  const [data, setData] = useState<HistoryResponse | null>(null);

  /*初始化默认时间范围为最近 7 天*/
  useEffect(() => {
    const initialRange = getDateRangeByPreset('7d');
    setStartDate(initialRange.startDate);
    setEndDate(initialRange.endDate);
  }, []);

  /*切换预设时间范围后自动刷新开始和结束日期*/
  useEffect(() => {
    if (datePreset === 'custom') {
      return;
    }

    const nextRange = getDateRangeByPreset(datePreset);
    setStartDate(nextRange.startDate);
    setEndDate(nextRange.endDate);
    setPage(1);
  }, [datePreset]);

  /*筛选条件变化后重新加载健康历史数据*/
  useEffect(() => {
    if (!currentPersonId || !startDate || !endDate) {
      return;
    }

    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError('');

      try {
        const params = buildHistoryQuery({
          personId: currentPersonId,
          metric,
          granularity,
          startDate,
          endDate,
          page,
          pageSize: 12,
          status: statusFilter,
          alarmRelatedOnly,
        });

        const response = await fetch(`/api/health-history?${params.toString()}`, { cache: 'no-store' });
        const json = await parseJsonResponse<HistoryResponse & { error?: string }>(response, '历史数据加载失败');

        if (!response.ok) {
          throw new Error(json.error || '历史数据加载失败');
        }

        if (!cancelled) {
          setData(json);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '历史数据加载失败');
          setData(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [currentPersonId, metric, granularity, startDate, endDate, page, statusFilter, alarmRelatedOnly]);

  /*导出当前筛选结果为 CSV 或 TXT 文件*/
  async function handleExport(format: 'csv' | 'txt') {
    if (!currentPersonId || !startDate || !endDate) {
      return;
    }

    setExporting(format);
    try {
      const params = buildHistoryQuery({
        personId: currentPersonId,
        metric,
        granularity,
        startDate,
        endDate,
        page: 1,
        pageSize: 5000,
        status: statusFilter,
        alarmRelatedOnly,
      });

      const response = await fetch(`/api/health-history?${params.toString()}`, { cache: 'no-store' });
      const json = await parseJsonResponse<HistoryResponse & { error?: string }>(response, '导出失败');

      if (!response.ok) {
        throw new Error(json.error || '导出失败');
      }

      const personName = json.person.name;
      const metricLabel = metricConfigs[metric].label;
      const fileBaseName = `${personName}-${metricLabel}-历史数据`;

      if (format === 'csv') {
        const rows = [
          ['监测对象', '指标', '记录时间', '数值', '设备', '状态', '异常说明', '关联报警', '报警说明'],
          ...json.records.map((record) => [
            personName,
            metricLabel,
            new Date(record.recordedAt).toLocaleString('zh-CN'),
            record.displayValue,
            record.deviceId ? `设备 ${record.deviceId}` : '未关联设备',
            record.abnormal ? '异常' : '正常',
            record.abnormalReasons.join('；') || '',
            record.alarmRelated ? '是' : '否',
            record.relatedAlarms.map((alarm) => `${alarm.label}(${alarm.level === 'critical' ? '紧急' : '警告'})`).join('；'),
          ]),
        ];
        const csv = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\n');
        downloadFile(`\uFEFF${csv}`, `${fileBaseName}.csv`, 'text/csv;charset=utf-8');
        return;
      }

      const text = [
        `${personName} - ${metricLabel} 历史健康数据`,
        `时间范围：${startDate} 至 ${endDate}`,
        `趋势粒度：${granularity === 'raw' ? '原始点位' : granularity === 'hour' ? '按小时' : '按天'}`,
        `状态筛选：${statusFilter === 'all' ? '全部' : statusFilter === 'abnormal' ? '仅异常' : '仅正常'}`,
        `仅看报警相关：${alarmRelatedOnly ? '是' : '否'}`,
        '',
        '数据摘要',
        `有效记录数：${json.summary.recordCount}`,
        `异常记录数：${json.summary.abnormalCount}`,
        `报警相关记录数：${json.summary.alarmRelatedCount}`,
        `最近记录时间：${json.summary.latestAt ? new Date(json.summary.latestAt).toLocaleString('zh-CN') : '--'}`,
        '',
        '历史明细',
        ...json.records.map((record, index) => [
          `${index + 1}. ${new Date(record.recordedAt).toLocaleString('zh-CN')}`,
          `   数值：${record.displayValue}`,
          `   设备：${record.deviceId ? `设备 ${record.deviceId}` : '未关联设备'}`,
          `   状态：${record.abnormal ? '异常' : '正常'}`,
          `   异常说明：${record.abnormalReasons.join('，') || '无'}`,
          `   关联报警：${record.relatedAlarms.length > 0 ? record.relatedAlarms.map((alarm) => `${alarm.label} - ${alarm.message}`).join('；') : '无'}`,
        ].join('\n')),
      ].join('\n');

      downloadFile(text, `${fileBaseName}.txt`, 'text/plain;charset=utf-8');
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败');
    } finally {
      setExporting(null);
    }
  }

  /*生成顶部摘要卡片数据*/
  const currentMetricConfig = metricConfigs[metric];
  const summaryCards = useMemo(() => (data ? buildSummaryCards(metric, data.summary) : []), [data, metric]);
  /*生成当前指标的参考阈值标签*/
  const referenceBadges = useMemo(() => (data ? getMetricReferenceBadges(metric, data.threshold) : []), [data, metric]);
  /*根据模式生成页面标题说明文字*/
  const titleDescription = mode === 'admin'
    ? `${data?.person?.name ?? '当前监测对象'} 的 ${currentMetricConfig.label} 历史记录、趋势变化与异常统计`
    : `查看您的 ${currentMetricConfig.label} 历史记录、趋势变化与报警关联数据`;

  return (
    <div className="flex flex-col">
      {mode === 'admin' ? (
        <Header
          persons={persons.map((person) => ({ id: person.id, name: person.name }))}
          currentPersonId={currentPersonId}
          onPersonChange={setCurrentPersonId}
          alarmCount={alarmCount}
        />
      ) : (
        <UserHeader alarmCount={alarmCount} />
      )}

      <div className="space-y-6 p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <currentMetricConfig.icon className="h-7 w-7" style={{ color: currentMetricConfig.color }} />
              历史健康数据
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{titleDescription}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['24h', '7d', '30d', 'custom'] as const).map((preset) => (
              <Button
                key={preset}
                variant={datePreset === preset ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDatePreset(preset)}
                className={datePreset === preset ? 'bg-teal-600 hover:bg-teal-700' : ''}
              >
                {preset === '24h' ? '24小时' : preset === '7d' ? '7天' : preset === '30d' ? '30天' : '自定义'}
              </Button>
            ))}
          </div>
        </div>

        <Card>
          <CardContent className="pt-5">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">指标类型</span>
                <Select
                  value={metric}
                  onValueChange={(value: MetricKey) => {
                    setMetric(value);
                    setPage(1);
                    if (value === 'steps') {
                      setAlarmRelatedOnly(false);
                    }
                  }}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="选择指标" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="heart_rate">心率</SelectItem>
                    <SelectItem value="blood_oxygen">血氧</SelectItem>
                    <SelectItem value="blood_pressure">血压</SelectItem>
                    <SelectItem value="body_temp">体温</SelectItem>
                    <SelectItem value="steps">步数</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">趋势粒度</span>
                <Select
                  value={granularity}
                  onValueChange={(value: Granularity) => {
                    setGranularity(value);
                  }}
                >
                  <SelectTrigger className="w-36">
                    <SelectValue placeholder="趋势粒度" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="raw">原始点位</SelectItem>
                    <SelectItem value="hour">按小时</SelectItem>
                    <SelectItem value="day">按天</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">状态筛选</span>
                <Select
                  value={statusFilter}
                  onValueChange={(value: StatusFilter) => {
                    setStatusFilter(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-36">
                    <SelectValue placeholder="状态筛选" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部状态</SelectItem>
                    <SelectItem value="abnormal">仅异常</SelectItem>
                    <SelectItem value="normal">仅正常</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">报警相关</span>
                <Select
                  value={alarmRelatedOnly ? 'alarm' : 'all'}
                  onValueChange={(value) => {
                    setAlarmRelatedOnly(value === 'alarm');
                    setPage(1);
                  }}
                  disabled={metric === 'steps'}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="报警相关" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部记录</SelectItem>
                    <SelectItem value="alarm">仅报警相关</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CalendarDays className="h-3 w-3" />
                  开始日期
                </span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => {
                    setDatePreset('custom');
                    setStartDate(event.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-40 rounded-md border border-slate-200 bg-white px-3 text-sm"
                />
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CalendarDays className="h-3 w-3" />
                  结束日期
                </span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(event) => {
                    setDatePreset('custom');
                    setEndDate(event.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-40 rounded-md border border-slate-200 bg-white px-3 text-sm"
                />
              </div>

              <div className="ml-auto flex flex-wrap items-end gap-2">
                <Button variant="outline" size="sm" disabled={exporting !== null} onClick={() => void handleExport('csv')}>
                  <Download className="mr-2 h-4 w-4" />
                  {exporting === 'csv' ? '导出中...' : '导出 CSV'}
                </Button>
                <Button variant="outline" size="sm" disabled={exporting !== null} onClick={() => void handleExport('txt')}>
                  <FileText className="mr-2 h-4 w-4" />
                  {exporting === 'txt' ? '导出中...' : '导出 TXT'}
                </Button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {referenceBadges.map((item) => (
                  <Badge key={item} variant="outline" className="bg-slate-50 text-slate-700">
                    {item}
                  </Badge>
                ))}
                {metric === 'steps' && (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700">
                    步数暂无报警规则，仅支持异常筛选与导出
                  </Badge>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {data ? `共 ${data.pagination.total} 条历史记录` : '正在加载...'}
              </div>
            </div>
          </CardContent>
        </Card>

        {error ? (
          <Card>
            <CardContent className="py-10 text-center">
              <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-red-500" />
              <p className="text-sm text-red-600">{error}</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {summaryCards.map((item) => (
                <Card key={item.label}>
                  <CardContent className="pt-5">
                    <div className="mb-2 flex items-center gap-2">
                      <item.icon className={`h-4 w-4 ${item.colorClass}`} />
                      <span className="text-xs text-muted-foreground">{item.label}</span>
                    </div>
                    <div className="text-2xl font-bold tabular-nums text-slate-900">{item.value}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{item.hint}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <Card className="xl:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">趋势图</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    {loading ? (
                      <div className="flex h-full items-center justify-center">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                      </div>
                    ) : data && data.trend.length > 0 ? (
                      <TrendChart metric={metric} trend={data.trend} threshold={data.threshold} />
                    ) : (
                      <div className="flex h-full items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                        当前筛选条件下暂无趋势数据
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">数据摘要</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border bg-slate-50 p-4">
                    <div className="text-xs text-muted-foreground">最近记录时间</div>
                    <div className="mt-2 text-sm font-medium text-slate-900">
                      {data?.summary.latestAt ? new Date(data.summary.latestAt).toLocaleString('zh-CN') : '--'}
                    </div>
                  </div>
                  <div className="rounded-lg border bg-slate-50 p-4">
                    <div className="text-xs text-muted-foreground">异常记录数</div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-2xl font-bold text-red-600">{data?.summary.abnormalCount ?? '--'}</span>
                      <span className="text-xs text-muted-foreground">条</span>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-slate-50 p-4">
                    <div className="text-xs text-muted-foreground">报警相关记录数</div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-2xl font-bold text-orange-600">{data?.summary.alarmRelatedCount ?? '--'}</span>
                      <span className="text-xs text-muted-foreground">条</span>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-slate-50 p-4">
                    <div className="text-xs text-muted-foreground">有效记录数</div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-2xl font-bold text-slate-900">{data?.summary.recordCount ?? '--'}</span>
                      <span className="text-xs text-muted-foreground">条</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <CardTitle className="text-lg">历史明细</CardTitle>
                  {data && data.pagination.totalPages > 1 && (
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                        上一页
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        第 {data.pagination.page} / {data.pagination.totalPages} 页
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= data.pagination.totalPages}
                        onClick={() => setPage((current) => current + 1)}
                      >
                        下一页
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                  </div>
                ) : data && data.records.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th className="py-3 pr-4 font-medium">记录时间</th>
                          <th className="py-3 pr-4 font-medium">数值</th>
                          <th className="py-3 pr-4 font-medium">设备</th>
                          <th className="py-3 pr-4 font-medium">状态</th>
                          <th className="py-3 pr-4 font-medium">异常说明</th>
                          <th className="py-3 font-medium">关联报警</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.records.map((record) => (
                          <tr key={`${record.id}-${record.recordedAt}`} className="border-b last:border-0">
                            <td className="py-3 pr-4 text-slate-700">{new Date(record.recordedAt).toLocaleString('zh-CN')}</td>
                            <td className="py-3 pr-4 font-medium text-slate-900">{record.displayValue}</td>
                            <td className="py-3 pr-4 text-slate-600">{record.deviceId ? `设备 ${record.deviceId}` : '未关联设备'}</td>
                            <td className="py-3 pr-4">
                              <div className="flex flex-wrap gap-2">
                                <Badge
                                  variant="outline"
                                  className={
                                    record.abnormal
                                      ? 'border-red-200 bg-red-50 text-red-700'
                                      : 'border-green-200 bg-green-50 text-green-700'
                                  }
                                >
                                  {record.abnormal ? '异常' : '正常'}
                                </Badge>
                                {record.alarmRelated && (
                                  <Badge variant="outline" className="border-orange-200 bg-orange-50 text-orange-700">
                                    报警相关
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {record.abnormalReasons.length > 0 ? record.abnormalReasons.join('，') : '处于参考范围内'}
                            </td>
                            <td className="py-3 text-slate-600">
                              {record.relatedAlarms.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {record.relatedAlarms.map((alarm) => (
                                    <Badge
                                      key={`${record.id}-${alarm.id}`}
                                      variant="outline"
                                      className={alarm.level === 'critical' ? 'border-red-200 bg-red-50 text-red-700' : 'border-orange-200 bg-orange-50 text-orange-700'}
                                      title={alarm.message}
                                    >
                                      {alarm.label}
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                '无'
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center text-sm text-muted-foreground">当前筛选条件下暂无历史明细</div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
