import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/card';

interface AppUsageChartProps {
  appFrequencies: { [key: string]: number };
}

export function AppUsageChart({ appFrequencies }: AppUsageChartProps) {
  // Transform app frequencies into chart data
  const appNames: { [key: string]: string } = {
    zepto: 'Zepto',
    swiggy: 'Swiggy',
    bigbasket: 'BigBasket',
    jiomart: 'JioMart',
    blinkit: 'Blinkit',
    dunzo: 'Dunzo',
    flipkart_grocery: 'Flipkart Grocery',
    amazon_fresh: 'Amazon Fresh',
    bbnow: 'BB Now',
    bbdaily: 'BB Daily',
    country_delight: 'Country Delight',
    milkbasket: 'MilkBasket',
  };

  const data = Object.entries(appFrequencies)
    .filter(([_, frequency]) => frequency > 0)
    .map(([app, frequency]) => ({
      name: appNames[app] || app.replace(/_/g, ' '),
      frequency: frequency,
    }))
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 8); // Show top 8 apps

  if (data.length === 0) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">App Usage Frequency</h3>
        <div className="flex items-center justify-center h-40 text-muted-foreground">
          No app usage data available
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">App Usage Frequency</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="name"
            angle={-45}
            textAnchor="end"
            height={100}
            tick={{ fontSize: 12 }}
          />
          <YAxis label={{ value: 'Frequency', angle: -90, position: 'insideLeft' }} />
          <Tooltip formatter={(value: number) => value.toFixed(1)} />
          <Bar dataKey="frequency" fill="#06b6d4" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      {data.length > 0 && (
        <div className="mt-6 p-3 rounded-lg bg-cyan-50 dark:bg-cyan-950/30">
          <p className="text-sm text-muted-foreground">Most Used App</p>
          <p className="text-lg font-semibold text-cyan-600 dark:text-cyan-400">
            {data[0].name}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Frequency: {data[0].frequency.toFixed(1)}
          </p>
        </div>
      )}
    </Card>
  );
}
