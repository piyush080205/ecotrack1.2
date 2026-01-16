import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { DataSubmissionForm } from "./DataSubmissionForm";
import { ERSMEReportView } from "./ERSMEReportView";
import { ReportFinalization } from "./ReportFinalization";

interface AdminDashboardProps {
  userProfile: {
    institutionId: string;
    institution: { name: string; code: string } | null;
  };
}

export function AdminDashboard({ userProfile }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const departments = useQuery(api.departments.listByInstitution, {
    institutionId: userProfile.institutionId as any,
  });

  const monthlyRecords = useQuery(api.records.listByInstitution, {
    institutionId: userProfile.institutionId as any,
    month: selectedMonth,
    year: selectedYear,
  });

  const finalReports = useQuery(api.reports.getByInstitution, {
    institutionId: userProfile.institutionId as any,
  });

  const createDepartment = useMutation(api.departments.create);

  const [newDeptData, setNewDeptData] = useState({ name: "", code: "" });

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDepartment({
        ...newDeptData,
        institutionId: userProfile.institutionId as any,
      });
      toast.success("Department created successfully!");
      setNewDeptData({ name: "", code: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create department");
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "departments", label: "Departments", icon: "🏢" },
    { id: "data", label: "Data Entry", icon: "📝" },
    { id: "reports", label: "ERSME Reports", icon: "📈" },
    { id: "finalize", label: "Finalize Reports", icon: "🔒" },
  ];

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? "border-green-500 text-green-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-blue-50 rounded-lg p-6">
                  <div className="text-2xl font-bold text-blue-900">
                    {departments?.length || 0}
                  </div>
                  <div className="text-blue-700">Total Departments</div>
                </div>
                <div className="bg-green-50 rounded-lg p-6">
                  <div className="text-2xl font-bold text-green-900">
                    {monthlyRecords?.length || 0}
                  </div>
                  <div className="text-green-700">Records This Month</div>
                </div>
                <div className="bg-purple-50 rounded-lg p-6">
                  <div className="text-2xl font-bold text-purple-900">
                    {finalReports?.length || 0}
                  </div>
                  <div className="text-purple-700">Finalized Reports</div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">System Status</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Data Collection</span>
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">ERSME Engine</span>
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      Operational
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">AI Commentary</span>
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      Available
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Blockchain Integration</span>
                    <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
                      Testnet Ready
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Departments Tab */}
          {activeTab === "departments" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Department Management</h3>
              </div>

              {/* Create Department Form */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h4 className="font-medium text-gray-900 mb-4">Add New Department</h4>
                <form onSubmit={handleCreateDepartment} className="flex gap-4">
                  <input
                    type="text"
                    placeholder="Department Name"
                    value={newDeptData.name}
                    onChange={(e) => setNewDeptData(prev => ({ ...prev, name: e.target.value }))}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Code"
                    value={newDeptData.code}
                    onChange={(e) => setNewDeptData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    className="w-32 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    required
                  />
                  <button
                    type="submit"
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Add
                  </button>
                </form>
              </div>

              {/* Departments List */}
              <div className="space-y-4">
                {departments?.map((dept) => (
                  <div key={dept._id} className="bg-white border rounded-lg p-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold text-gray-900">{dept.name}</h4>
                        <p className="text-sm text-gray-600">Code: {dept.code}</p>
                      </div>
                      <div className="text-sm text-gray-500">
                        Created: {new Date(dept.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data Entry Tab */}
          {activeTab === "data" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Data Entry</h3>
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
                    {Array.from({ length: 5 }, (_, i) => (
                      <option key={i} value={new Date().getFullYear() - i}>
                        {new Date().getFullYear() - i}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {departments && departments.length > 0 ? (
                <DataSubmissionForm
                  departments={departments}
                  selectedMonth={selectedMonth}
                  selectedYear={selectedYear}
                />
              ) : (
                <div className="text-center py-12 text-gray-500">
                  Create departments first to start data entry
                </div>
              )}
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === "reports" && (
            <ERSMEReportView
              institutionId={userProfile.institutionId as any}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
            />
          )}

          {/* Finalize Tab */}
          {activeTab === "finalize" && (
            <ReportFinalization
              institutionId={userProfile.institutionId as any}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
            />
          )}
        </div>
      </div>
    </div>
  );
}
