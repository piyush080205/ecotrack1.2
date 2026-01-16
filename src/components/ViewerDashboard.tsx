import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

interface ViewerDashboardProps {
  userProfile: {
    institutionId: string;
    institution: { name: string; code: string } | null;
  };
}

export function ViewerDashboard({ userProfile }: ViewerDashboardProps) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const finalReports = useQuery(api.reports.getByInstitution, {
    institutionId: userProfile.institutionId as any,
  });

  const monthlyRecords = useQuery(api.records.listByInstitution, {
    institutionId: userProfile.institutionId as any,
    month: selectedMonth,
    year: selectedYear,
  });

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 rounded-lg p-6">
          <div className="text-2xl font-bold text-blue-900">
            {finalReports?.length || 0}
          </div>
          <div className="text-blue-700">Total Reports</div>
        </div>
        <div className="bg-green-50 rounded-lg p-6">
          <div className="text-2xl font-bold text-green-900">
            {monthlyRecords?.length || 0}
          </div>
          <div className="text-green-700">Current Month Records</div>
        </div>
        <div className="bg-purple-50 rounded-lg p-6">
          <div className="text-2xl font-bold text-purple-900">
            {finalReports?.filter(r => r.blockchainVerified).length || 0}
          </div>
          <div className="text-purple-700">Blockchain Verified</div>
        </div>
      </div>

      {/* Reports List */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Published Reports</h3>
        <div className="space-y-4">
          {finalReports?.map((report) => (
            <div key={report._id} className="border rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-semibold text-gray-900">
                    {new Date(0, report.month - 1).toLocaleString('default', { month: 'long' })} {report.year} Report
                  </h4>
                  <p className="text-sm text-gray-600 mt-1">
                    Finalized: {new Date(report.finalizedAt).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Hash: {report.reportHash.substring(0, 16)}...
                  </p>
                </div>
                <div className="text-right">
                  <div className={`px-3 py-1 rounded-full text-sm ${
                    report.blockchainVerified 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {report.blockchainVerified ? 'Verified' : 'Pending'}
                  </div>
                  {report.aiCommentary && (
                    <div className="text-xs text-blue-600 mt-1">AI Analysis Available</div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Verification Tool */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Verification</h3>
        <p className="text-gray-600 mb-4">
          Verify the authenticity of any EcoTrack report using its hash
        </p>
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Enter report hash..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
          />
          <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
            Verify
          </button>
        </div>
      </div>
    </div>
  );
}
