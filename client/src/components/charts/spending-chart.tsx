import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/card';

interface SpendingChartProps {
  totalSpend: number;
  onlineSpend: number;
}

export function SpendingChart({ totalSpend, onlineSpend }: SpendingChartProps) {
  const offlineSpend = totalSpend - onlineSpend;
  const onlinePercent = totalSpend > 0 ? Math.round((onlineSpend / totalSpend) * 100) : 0;

  const data = [
    {
      name: 'Online',
      value: onlineSpend,
      percent: onlinePercent,
    },
    {
      name: 'Offline',
      value: offlineSpend,
      percent: 100 - onlinePercent,
    },
  ];

  const COLORS = ['#3b82f6', '#8b5cf6'];

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Spending Pattern (Monthly)</h3>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={2}
            dataKey="value"
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`}
            labelFormatter={(label: string) => label}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>

      <div className="grid grid-cols-2 gap-4 mt-6">
        <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30">
          <p className="text-sm text-muted-foreground">Online Spend</p>
          <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">
            ₹{Math.round(onlineSpend).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{onlinePercent}% of total</p>
        </div>
        <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-950/30">
          <p className="text-sm text-muted-foreground">Offline Spend</p>
          <p className="text-lg font-semibold text-purple-600 dark:text-purple-400">
            ₹{Math.round(offlineSpend).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{100 - onlinePercent}% of total</p>
        </div>
      </div>
    </Card>
  );
}
