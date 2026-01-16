import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { DataSubmissionForm } from "./DataSubmissionForm";

interface DepartmentDashboardProps {
  userProfile: {
    departmentId?: string;
    institutionId: string;
    department: { name: string; code: string } | null;
  };
}

export function DepartmentDashboard({ userProfile }: DepartmentDashboardProps) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const departmentRecords = useQuery(
    api.records.listByDepartment,
    userProfile.departmentId
      ? {
          departmentId: userProfile.departmentId as any,
          year: selectedYear,
        }
      : "skip"
  );

  if (!userProfile.department || !userProfile.departmentId) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">⚠️ Department assignment required</div>
        <p className="text-gray-600">Please contact your administrator to assign you to a department.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Department Info */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          {userProfile.department.name} Dashboard
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="text-lg font-semibold text-blue-900">
              {departmentRecords?.length || 0}
            </div>
            <div className="text-blue-700">Records This Year</div>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <div className="text-lg font-semibold text-green-900">
              {departmentRecords?.filter(r => !r.locked).length || 0}
            </div>
            <div className="text-green-700">Editable Records</div>
          </div>
        </div>
      </div>

      {/* Data Entry */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Submit Monthly Data</h3>
          <div className="flex gap-4">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {new Date(0, i).toLocaleString('default', { month: 'long' })}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            >
              {Array.from({ length: 3 }, (_, i) => (
                <option key={i} value={new Date().getFullYear() - i}>
                  {new Date().getFullYear() - i}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataSubmissionForm
          departments={[{
            _id: userProfile.departmentId,
            name: userProfile.department.name,
            code: userProfile.department.code,
            institutionId: userProfile.institutionId,
            createdAt: Date.now(),
          }]}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          singleDepartment={true}
        />
      </div>

      {/* Recent Records */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Submissions</h3>
        <div className="space-y-3">
          {departmentRecords?.slice(0, 5).map((record) => (
            <div key={record._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <div>
                <div className="font-medium">
                  {new Date(0, record.month - 1).toLocaleString('default', { month: 'long' })} {record.year}
                </div>
                <div className="text-sm text-gray-600">
                  Energy: {record.energyConsumption} kWh | Water: {record.waterUsage} L
                </div>
              </div>
              <div className="text-right">
                <div className={`px-2 py-1 rounded text-sm ${
                  record.locked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                }`}>
                  {record.locked ? 'Locked' : 'Editable'}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {new Date(record.submittedAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
