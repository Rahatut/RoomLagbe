import { Card, CardContent } from '../ui/card';

export default function StatCard({ label, value, icon: Icon, iconClass, valueClass = '' }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">{label}</p>
            <p className={`text-2xl font-semibold mt-1 ${valueClass}`}>{value}</p>
          </div>
          <Icon className={`h-10 w-10 ${iconClass}`} />
        </div>
      </CardContent>
    </Card>
  );
}
