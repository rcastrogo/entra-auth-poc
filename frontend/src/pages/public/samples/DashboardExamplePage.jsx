import { useState } from 'react';
import { Button, Card, Icon, SectionHeader, useToast } from '@/components/ui/ui';
import { colSpan, grid } from '@/components/ui/dashboard/tokens';
import BarChart from '@/components/ui/dashboard/BarChart';
import CBarChart from '@/components/ui/dashboard/CBarChart';
import CDonutChart from '@/components/ui/dashboard/CDonutChart';
import CKPI from '@/components/ui/dashboard/CKPI';
import CLineChart from '@/components/ui/dashboard/CLineChart';
import DataTable from '@/components/ui/dashboard/DataTable';
import DonutChart from '@/components/ui/dashboard/DonutChart';
import EmptyState from '@/components/ui/dashboard/EmptyState';
import GaugeChart from '@/components/ui/dashboard/GaugeChart';
import Heatmap from '@/components/ui/dashboard/Heatmap';
import Histogram from '@/components/ui/dashboard/Histogram';
import KpiCard from '@/components/ui/dashboard/KpiCard';
import LineChart from '@/components/ui/dashboard/LineChart';
import MetricComparison from '@/components/ui/dashboard/MetricComparison';
import Panel from '@/components/ui/dashboard/Panel';
import ProgressBar from '@/components/ui/dashboard/ProgressBar';
import Skeleton from '@/components/ui/dashboard/Skeleton';
import Sparkline from '@/components/ui/dashboard/Sparkline';
import StackedBarChart from '@/components/ui/dashboard/StackedBarChart';
import StatWithTrend from '@/components/ui/dashboard/StatWithTrend';
import StatusBadge from '@/components/ui/dashboard/StatusBadge';
import TopList from '@/components/ui/dashboard/TopList';
import ValueSelector from '@/components/ui/dashboard/ValueSelector';

// Datos ficticios de ejemplo
const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const trend = [12, 18, 15, 25, 22, 30, 34];
const daily = DAYS.map((label, i) => ({ label, cost: trend[i] / 4 }));
const multi = DAYS.map((label, i) => ({ label, values: { a: trend[i], b: 30 - i * 2 } }));
const series = [{ key: 'a', label: 'GPT-4o', color: 'var(--chart-1)' }, { key: 'b', label: 'Claude', color: 'var(--chart-2)' }];
const models = [
  { label: 'gpt-4o', value: 55, color: 'var(--chart-1)' },
  { label: 'claude', value: 30, color: 'var(--chart-2)' },
  { label: 'llama', value: 15, color: 'var(--chart-3)' },
];
const latencies = [120, 150, 180, 210, 220, 260, 300, 340, 420, 510, 640, 850];
const heat = Array.from({ length: 7 * 24 }, (_, i) => ({
  date: `2026-12-${String(14 + Math.floor(i / 24)).padStart(2, '0')}`,
  hour: i % 24,
  value: (i * 37) % 90,
}));
const rows = Array.from({ length: 12 }, (_, i) => ({
  id: `inv-${String(i + 1).padStart(3, '0')}`,
  model: models[i % 3].label,
  status: i % 5 === 4 ? 'danger' : 'success',
  cost: 0.0042 * (i + 1),
}));
const columns = [
  { key: 'id', header: 'ID' },
  { key: 'model', header: 'Modelo' },
  { key: 'status', header: 'Estado', render: (r) => <StatusBadge status={r.status}>{r.status === 'success' ? 'Correcto' : 'Error'}</StatusBadge> },
  { key: 'cost', header: 'Coste', align: 'right', render: (r) => `$${r.cost.toFixed(4)}` },
];

export default function DashboardExamplePage() {
  const toast = useToast();
  const [range, setRange] = useState('7d');
  const [loading, setLoading] = useState(false);
  const pick = (item) => toast.success(`Seleccionado: ${item.label}`);

  const simulate = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1500);
  };

  const panel = (title, span, children) => (
    <Panel title={title} className={colSpan[span]}>
      {loading ? <Skeleton height={80} /> : children}
    </Panel>
  );

  return (
    <div className="space-y-5">
      <Card>
        <SectionHeader
          title="Componentes de dashboard"
          description="KPIs y gráficos con datos ficticios"
          actions={<>
            <ValueSelector value={range} onChange={setRange} />
            <Button variant="outline" loading={loading} onClick={simulate}><Icon name="refresh" />Simular carga</Button>
          </>}
        />
      </Card>
      <div className={grid}>
          {panel('KpiCard', 3, <KpiCard label="Coste total" value="$42.85" unit="USD" delta={12.4} deltaLabel="vs previo" />)}
          {panel('CKPI', 3, <CKPI label="Tasa de éxito" value="99.4%" subtitle={`Rango: ${range}`} color="green" />)}
          {panel('StatWithTrend', 3, <StatWithTrend label="Invocaciones" value="14.250" data={trend} delta={5.2} />)}
          {panel('Sparkline', 3, <Sparkline data={trend} color="var(--chart-2)" height={60} />)}

          {panel('LineChart', 8, <LineChart data={multi} series={series} />)}
          {panel('GaugeChart', 4, <GaugeChart value={82} max={100} label="Uso de memoria" unit="%" />)}

          {panel('CLineChart (seleccionable)', 6, <CLineChart data={daily} valueKey="cost" onSelect={pick} />)}
          {panel('StackedBarChart', 6, <StackedBarChart data={multi} series={series} />)}

          {panel('DonutChart', 6, <DonutChart data={models} centerLabel="Llamadas" />)}
          {panel('CDonutChart (seleccionable)', 6, <CDonutChart data={models} centerLabel="Llamadas" onSelect={pick} />)}

          {panel('BarChart', 4, <BarChart data={models} />)}
          {panel('CBarChart (seleccionable)', 4, <CBarChart data={models} onSelect={pick} />)}
          {panel('Histogram', 4, <Histogram values={latencies} bins={5} formatValue={(v) => `${Math.round(v)}ms`} />)}

          {panel('Heatmap', 12, <Heatmap data={heat} />)}

          {panel('MetricComparison', 4, <MetricComparison current={4.87} previous={4} currentLabel="Actual" previousLabel="Anterior" formatValue={(v) => `$${v.toFixed(2)}`} />)}
          {panel('ProgressBar', 4, <ProgressBar value={75} max={100} label="Cuota de tokens" variant="warning" />)}
          {panel('TopList', 4, <TopList items={models} formatValue={(v) => `${v} msgs`} />)}

          {panel('DataTable', 8, <DataTable columns={columns} rows={rows} pageSize={5} searchable />)}
          {panel('EmptyState', 4, <EmptyState title="Sin ejecuciones" description="Amplía el rango temporal." />)}
        </div>
    </div>
  );
}
