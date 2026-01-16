import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function SetupWizard() {
  const [step, setStep] = useState(1);
  const [institutionData, setInstitutionData] = useState({
    name: "",
    code: "",
    address: "",
    studentCount: 1000,
  });

  const createInstitution = useMutation(api.institutions.create);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await createInstitution(institutionData);
      toast.success("Institution created successfully!");
      // The page will automatically refresh due to the user profile query
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create institution");
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to EcoTrack</h2>
          <p className="text-gray-600">Let's set up your institution's environmental tracking system</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Institution Name
            </label>
            <input
              type="text"
              required
              value={institutionData.name}
              onChange={(e) => setInstitutionData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., Green Valley University"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Institution Code
            </label>
            <input
              type="text"
              required
              value={institutionData.code}
              onChange={(e) => setInstitutionData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., GVU2024"
            />
            <p className="text-sm text-gray-500 mt-1">Unique identifier for your institution</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Address
            </label>
            <textarea
              required
              value={institutionData.address}
              onChange={(e) => setInstitutionData(prev => ({ ...prev, address: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              rows={3}
              placeholder="Full institutional address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Student Count
            </label>
            <input
              type="number"
              required
              min="1"
              value={institutionData.studentCount}
              onChange={(e) => setInstitutionData(prev => ({ ...prev, studentCount: parseInt(e.target.value) }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Total number of students"
            />
            <p className="text-sm text-gray-500 mt-1">Used for calculating per-student intensity metrics</p>
          </div>

          <button
            type="submit"
            className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-green-700 transition-colors"
          >
            Create Institution & Continue
          </button>
        </form>

        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">What happens next?</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• You'll be set up as the institution administrator</li>
            <li>• Create departments and assign users</li>
            <li>• Start collecting monthly environmental data</li>
            <li>• Generate ERSME reports and blockchain certificates</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
