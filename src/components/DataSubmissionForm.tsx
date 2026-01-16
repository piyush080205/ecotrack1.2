import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface Department {
  _id: string;
  name: string;
  code: string;
  institutionId: string;
  createdAt: number;
}

interface DataSubmissionFormProps {
  departments: Department[];
  selectedMonth: number;
  selectedYear: number;
  singleDepartment?: boolean;
}

export function DataSubmissionForm({ 
  departments, 
  selectedMonth, 
  selectedYear, 
  singleDepartment = false 
}: DataSubmissionFormProps) {
  const [selectedDepartment, setSelectedDepartment] = useState(
    singleDepartment ? departments[0]?._id : ""
  );
  const [formData, setFormData] = useState({
    energyConsumption: "",
    waterUsage: "",
    wasteGenerated: "",
    fuelConsumption: "",
    notes: "",
  });

  const submitRecord = useMutation(api.records.submit);
  const generateERSME = useMutation(api.ersme.generateReport);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedDepartment) {
      toast.error("Please select a department");
      return;
    }

    try {
      const recordId = await submitRecord({
        departmentId: selectedDepartment as any,
        month: selectedMonth,
        year: selectedYear,
        energyConsumption: parseFloat(formData.energyConsumption),
        waterUsage: parseFloat(formData.waterUsage),
        wasteGenerated: parseFloat(formData.wasteGenerated),
        fuelConsumption: parseFloat(formData.fuelConsumption),
        notes: formData.notes || undefined,
      });

      // Generate ERSME report automatically
      await generateERSME({ recordId });

      toast.success("Data submitted and ERSME report generated successfully!");
      
      // Reset form
      setFormData({
        energyConsumption: "",
        waterUsage: "",
        wasteGenerated: "",
        fuelConsumption: "",
        notes: "",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit data");
    }
  };

  return (
    <div className="bg-gray-50 rounded-lg p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        {!singleDepartment && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Department
            </label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              required
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept._id} value={dept._id}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Energy Consumption (kWh)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.energyConsumption}
              onChange={(e) => setFormData(prev => ({ ...prev, energyConsumption: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., 15000.50"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Water Usage (Liters)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.waterUsage}
              onChange={(e) => setFormData(prev => ({ ...prev, waterUsage: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., 50000.00"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Waste Generated (Kg)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.wasteGenerated}
              onChange={(e) => setFormData(prev => ({ ...prev, wasteGenerated: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., 2500.75"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fuel Consumption (Liters)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.fuelConsumption}
              onChange={(e) => setFormData(prev => ({ ...prev, fuelConsumption: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., 1200.00"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Notes (Optional)
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            rows={3}
            placeholder="Any additional context or explanations..."
          />
        </div>

        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">
            Submitting data for: <strong>
              {new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' })} {selectedYear}
            </strong>
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
          >
            Submit Data & Generate ERSME
          </button>
        </div>
      </form>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="font-semibold text-blue-900 mb-2">Data Validation Guidelines</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Energy: 0 - 1,000,000 kWh (typical range for institutional consumption)</li>
          <li>• Water: 0 - 10,000,000 L (includes all campus water usage)</li>
          <li>• Waste: 0 - 100,000 kg (solid waste generated monthly)</li>
          <li>• Fuel: 0 - 100,000 L (vehicles, generators, heating systems)</li>
          <li>• Values outside these ranges will trigger validation warnings</li>
        </ul>
      </div>
    </div>
  );
}
