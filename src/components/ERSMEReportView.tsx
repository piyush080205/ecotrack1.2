import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

interface ERSMEReportViewProps {
  institutionId: string;
  selectedMonth: number;
  selectedYear: number;
}

export function ERSMEReportView({ institutionId, selectedMonth, selectedYear }: ERSMEReportViewProps) {
  const monthlyRecords = useQuery(api.records.listByInstitution, {
    institutionId: institutionId as any,
    month: selectedMonth,
    year: selectedYear,
  });

  if (!monthlyRecords || monthlyRecords.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 mb-4">📊 No data available</div>
        <p className="text-gray-600">
          No records found for {new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' })} {selectedYear}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          ERSME Analysis - {new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' })} {selectedYear}
        </h3>
        <div className="text-sm text-gray-600">
          {monthlyRecords.length} department{monthlyRecords.length !== 1 ? 's' : ''} reporting
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="text-lg font-semibold text-blue-900">
            {monthlyRecords.reduce((sum, r) => sum + r.energyConsumption, 0).toLocaleString()}
          </div>
          <div className="text-blue-700 text-sm">Total Energy (kWh)</div>
        </div>
        <div className="bg-green-50 rounded-lg p-4">
          <div className="text-lg font-semibold text-green-900">
            {monthlyRecords.reduce((sum, r) => sum + r.waterUsage, 0).toLocaleString()}
          </div>
          <div className="text-green-700 text-sm">Total Water (L)</div>
        </div>
        <div className="bg-yellow-50 rounded-lg p-4">
          <div className="text-lg font-semibold text-yellow-900">
            {monthlyRecords.reduce((sum, r) => sum + r.wasteGenerated, 0).toLocaleString()}
          </div>
          <div className="text-yellow-700 text-sm">Total Waste (kg)</div>
        </div>
        <div className="bg-purple-50 rounded-lg p-4">
          <div className="text-lg font-semibold text-purple-900">
            {monthlyRecords.reduce((sum, r) => sum + r.fuelConsumption, 0).toLocaleString()}
          </div>
          <div className="text-purple-700 text-sm">Total Fuel (L)</div>
        </div>
      </div>

      {/* Department Records */}
      <div className="space-y-4">
        {monthlyRecords.map((record) => (
          <ERSMERecordCard key={record._id} recordId={record._id} />
        ))}
      </div>
    </div>
  );
}

function ERSMERecordCard({ recordId }: { recordId: string }) {
  const ersmeReport = useQuery(api.ersme.getByRecord, { recordId: recordId as any });

  if (!ersmeReport) {
    return (
      <div className="bg-white border rounded-lg p-6">
        <div className="text-center text-gray-500">
          ERSME analysis not available for this record
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border rounded-lg p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h4 className="font-semibold text-gray-900">Department Analysis</h4>
          <p className="text-sm text-gray-600">
            Overall Score: <span className={`font-semibold ${
              ersmeReport.overallScore >= 80 ? 'text-green-600' :
              ersmeReport.overallScore >= 60 ? 'text-yellow-600' : 'text-red-600'
            }`}>
              {ersmeReport.overallScore.toFixed(1)}/100
            </span>
          </p>
        </div>
        <div className="text-right text-sm text-gray-500">
          Calculated: {new Date(ersmeReport.calculatedAt).toLocaleDateString()}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <MetricCard
          title="Energy"
          current={ersmeReport.energyIntensity}
          baseline={ersmeReport.energyBaseline}
          variance={ersmeReport.energyVariance}
          unit="kWh/student"
        />
        <MetricCard
          title="Water"
          current={ersmeReport.waterIntensity}
          baseline={ersmeReport.waterBaseline}
          variance={ersmeReport.waterVariance}
          unit="L/student"
        />
        <MetricCard
          title="Waste"
          current={ersmeReport.wasteIntensity}
          baseline={ersmeReport.wasteBaseline}
          variance={ersmeReport.wasteVariance}
          unit="kg/student"
        />
        <MetricCard
          title="Fuel"
          current={ersmeReport.fuelIntensity}
          baseline={ersmeReport.fuelBaseline}
          variance={ersmeReport.fuelVariance}
          unit="L/student"
        />
      </div>

      {/* Risk Flags */}
      {ersmeReport.riskFlags.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h5 className="font-semibold text-red-900 mb-2">⚠️ Risk Flags</h5>
          <ul className="text-sm text-red-800 space-y-1">
            {ersmeReport.riskFlags.map((flag, index) => (
              <li key={index}>• {flag}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MetricCard({ 
  title, 
  current, 
  baseline, 
  variance, 
  unit 
}: { 
  title: string;
  current: number;
  baseline: number;
  variance: number;
  unit: string;
}) {
  const isPositiveVariance = variance > 0;
  const isHighVariance = Math.abs(variance) > 20;

  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <h6 className="font-medium text-gray-900 mb-2">{title}</h6>
      <div className="space-y-1">
        <div className="text-sm">
          <span className="text-gray-600">Current: </span>
          <span className="font-semibold">{current.toFixed(2)} {unit}</span>
        </div>
        <div className="text-sm">
          <span className="text-gray-600">Baseline: </span>
          <span>{baseline.toFixed(2)} {unit}</span>
        </div>
        <div className="text-sm">
          <span className="text-gray-600">Variance: </span>
          <span className={`font-semibold ${
            isHighVariance 
              ? (isPositiveVariance ? 'text-red-600' : 'text-green-600')
              : 'text-gray-700'
          }`}>
            {variance > 0 ? '+' : ''}{variance.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
