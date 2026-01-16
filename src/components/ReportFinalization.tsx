import { useState } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface ReportFinalizationProps {
  institutionId: string;
  selectedMonth: number;
  selectedYear: number;
}

export function ReportFinalization({ 
  institutionId, 
  selectedMonth, 
  selectedYear 
}: ReportFinalizationProps) {
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  const monthlyRecords = useQuery(api.records.listByInstitution, {
    institutionId: institutionId as any,
    month: selectedMonth,
    year: selectedYear,
  });

  const finalReports = useQuery(api.reports.getByInstitution, {
    institutionId: institutionId as any,
    month: selectedMonth,
    year: selectedYear,
  });

  const finalizeReport = useMutation(api.reports.finalize);
  const generateAICommentary = useAction(api.reports.generateAICommentary);

  const existingReport = finalReports?.[0];
  const canFinalize = monthlyRecords && monthlyRecords.length > 0 && !existingReport;

  const handleFinalize = async () => {
    try {
      const result = await finalizeReport({
        institutionId: institutionId as any,
        month: selectedMonth,
        year: selectedYear,
      });
      
      toast.success(`Report finalized successfully! Hash: ${result.reportHash.substring(0, 16)}...`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to finalize report");
    }
  };

  const handleGenerateAI = async () => {
    if (!existingReport) return;
    
    setIsGeneratingAI(true);
    try {
      await generateAICommentary({ reportId: existingReport._id });
      toast.success("AI commentary generated successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate AI commentary");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          Report Finalization - {new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' })} {selectedYear}
        </h3>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 rounded-lg p-6">
          <div className="text-2xl font-bold text-blue-900">
            {monthlyRecords?.length || 0}
          </div>
          <div className="text-blue-700">Department Records</div>
        </div>
        <div className="bg-green-50 rounded-lg p-6">
          <div className="text-2xl font-bold text-green-900">
            {monthlyRecords?.filter(r => r.validated).length || 0}
          </div>
          <div className="text-green-700">Validated Records</div>
        </div>
        <div className="bg-purple-50 rounded-lg p-6">
          <div className="text-2xl font-bold text-purple-900">
            {existingReport ? 1 : 0}
          </div>
          <div className="text-purple-700">Finalized Reports</div>
        </div>
      </div>

      {/* Finalization Actions */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        {!existingReport ? (
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900">Finalize Monthly Report</h4>
            <p className="text-gray-600">
              Finalization will lock all records for this month and generate a blockchain-ready report with SHA-256 hash verification.
            </p>
            
            {canFinalize ? (
              <div className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h5 className="font-semibold text-yellow-900 mb-2">⚠️ Important Notice</h5>
                  <ul className="text-sm text-yellow-800 space-y-1">
                    <li>• All department records will be permanently locked</li>
                    <li>• ERSME calculations will be consolidated</li>
                    <li>• A cryptographic hash will be generated for verification</li>
                    <li>• This action cannot be undone</li>
                  </ul>
                </div>
                
                <button
                  onClick={handleFinalize}
                  className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
                >
                  🔒 Finalize Report & Lock Records
                </button>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                {monthlyRecords?.length === 0 
                  ? "No records available for finalization" 
                  : "Ensure all records are validated before finalizing"
                }
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="text-lg font-semibold text-gray-900">Report Finalized</h4>
                <p className="text-gray-600">
                  This month's report has been finalized and locked.
                </p>
              </div>
              <div className="text-right">
                <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                  ✅ Finalized
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {new Date(existingReport.finalizedAt).toLocaleDateString()}
                </div>
              </div>
            </div>

            {/* Report Details */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h5 className="font-semibold text-gray-900 mb-3">Report Details</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Report Hash:</span>
                  <div className="font-mono text-xs bg-white p-2 rounded border mt-1">
                    {existingReport.reportHash}
                  </div>
                </div>
                <div>
                  <span className="text-gray-600">Blockchain Status:</span>
                  <div className={`mt-1 px-2 py-1 rounded text-xs ${
                    existingReport.blockchainVerified 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {existingReport.blockchainVerified ? 'Verified' : 'Pending Verification'}
                  </div>
                </div>
              </div>
            </div>

            {/* AI Commentary Section */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex justify-between items-center mb-3">
                <h5 className="font-semibold text-gray-900">AI Commentary</h5>
                {!existingReport.aiCommentary && (
                  <button
                    onClick={handleGenerateAI}
                    disabled={isGeneratingAI}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {isGeneratingAI ? "Generating..." : "🤖 Generate AI Analysis"}
                  </button>
                )}
              </div>
              
              {existingReport.aiCommentary ? (
                <div className="bg-white p-4 rounded border">
                  <div className="whitespace-pre-wrap text-sm text-gray-700">
                    {existingReport.aiCommentary}
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500 text-sm">
                  No AI commentary generated yet
                </div>
              )}
            </div>

            {/* Verification Tools */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h5 className="font-semibold text-blue-900 mb-3">🔍 Public Verification</h5>
              <p className="text-sm text-blue-800 mb-3">
                Anyone can verify this report's authenticity using the hash above.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => navigator.clipboard.writeText(existingReport.reportHash)}
                  className="px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
                >
                  📋 Copy Hash
                </button>
                <button
                  onClick={() => {
                    const url = `${window.location.origin}/verify?hash=${existingReport.reportHash}`;
                    navigator.clipboard.writeText(url);
                    toast.success("Verification URL copied to clipboard!");
                  }}
                  className="px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
                >
                  🔗 Copy Verification URL
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Reports */}
      {finalReports && finalReports.length > 1 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h4 className="text-lg font-semibold text-gray-900 mb-4">Previous Reports</h4>
          <div className="space-y-3">
            {finalReports.slice(1).map((report) => (
              <div key={report._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium">
                    {new Date(0, report.month - 1).toLocaleString('default', { month: 'long' })} {report.year}
                  </div>
                  <div className="text-sm text-gray-600">
                    Hash: {report.reportHash.substring(0, 16)}...
                  </div>
                </div>
                <div className="text-right">
                  <div className={`px-2 py-1 rounded text-sm ${
                    report.blockchainVerified 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {report.blockchainVerified ? 'Verified' : 'Pending'}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(report.finalizedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
