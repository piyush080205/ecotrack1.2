import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { AdminDashboard } from "./AdminDashboard";
import { DepartmentDashboard } from "./DepartmentDashboard";
import { ViewerDashboard } from "./ViewerDashboard";

interface DashboardProps {
  userProfile: {
    role: "admin" | "department" | "viewer";
    institutionId: string;
    departmentId?: string;
    fullName: string;
    institution: {
      name: string;
      code: string;
    } | null;
    department: {
      name: string;
      code: string;
    } | null;
  };
}

export function Dashboard({ userProfile }: DashboardProps) {
  if (!userProfile.institution) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">⚠️ Institution data not found</div>
        <p className="text-gray-600">Please contact support for assistance.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {userProfile.institution.name}
            </h1>
            <p className="text-gray-600 mt-1">
              {userProfile.role === "admin" && "Administrator Dashboard"}
              {userProfile.role === "department" && `Department: ${userProfile.department?.name}`}
              {userProfile.role === "viewer" && "Viewer Dashboard"}
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Welcome back,</div>
            <div className="font-semibold text-gray-900">{userProfile.fullName}</div>
            <div className="text-xs text-gray-500 mt-1">
              Role: {userProfile.role.charAt(0).toUpperCase() + userProfile.role.slice(1)}
            </div>
          </div>
        </div>
      </div>

      {/* Role-specific Dashboard */}
      {userProfile.role === "admin" && (
        <AdminDashboard userProfile={userProfile} />
      )}
      {userProfile.role === "department" && (
        <DepartmentDashboard userProfile={userProfile} />
      )}
      {userProfile.role === "viewer" && (
        <ViewerDashboard userProfile={userProfile} />
      )}
    </div>
  );
}
