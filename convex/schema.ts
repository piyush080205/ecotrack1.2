import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  institutions: defineTable({
    name: v.string(),
    code: v.string(), // Unique institution code
    address: v.string(),
    studentCount: v.number(),
    createdAt: v.number(),
  }).index("by_code", ["code"]),

  departments: defineTable({
    name: v.string(),
    institutionId: v.id("institutions"),
    code: v.string(), // Department code
    createdAt: v.number(),
  }).index("by_institution", ["institutionId"]),

  // Enhanced user table with role-based access
  userProfiles: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("admin"), v.literal("department"), v.literal("viewer")),
    institutionId: v.id("institutions"),
    departmentId: v.optional(v.id("departments")),
    fullName: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"])
    .index("by_institution", ["institutionId"]),

  monthlyRecords: defineTable({
    departmentId: v.id("departments"),
    institutionId: v.id("institutions"),
    month: v.number(), // 1-12
    year: v.number(),
    
    // Core metrics
    energyConsumption: v.number(), // kWh
    waterUsage: v.number(), // Liters
    wasteGenerated: v.number(), // Kg
    fuelConsumption: v.number(), // Liters
    
    // Metadata
    submittedBy: v.id("users"),
    submittedAt: v.number(),
    locked: v.boolean(),
    validated: v.boolean(),
    
    // Additional context
    notes: v.optional(v.string()),
  }).index("by_department_month", ["departmentId", "year", "month"])
    .index("by_institution_month", ["institutionId", "year", "month"])
    .index("by_locked", ["locked"]),

  ersmeReports: defineTable({
    recordId: v.id("monthlyRecords"),
    institutionId: v.id("institutions"),
    departmentId: v.id("departments"),
    month: v.number(),
    year: v.number(),
    
    // ERSME calculations
    energyBaseline: v.number(),
    energyVariance: v.number(),
    energyIntensity: v.number(),
    
    waterBaseline: v.number(),
    waterVariance: v.number(),
    waterIntensity: v.number(),
    
    wasteBaseline: v.number(),
    wasteVariance: v.number(),
    wasteIntensity: v.number(),
    
    fuelBaseline: v.number(),
    fuelVariance: v.number(),
    fuelIntensity: v.number(),
    
    // Risk flags
    riskFlags: v.array(v.string()),
    overallScore: v.number(), // 0-100
    
    calculatedAt: v.number(),
  }).index("by_record", ["recordId"])
    .index("by_institution_month", ["institutionId", "year", "month"]),

  finalReports: defineTable({
    institutionId: v.id("institutions"),
    month: v.number(),
    year: v.number(),
    
    // Report data
    ersmeJSON: v.string(), // Stringified ERSME data
    aiCommentary: v.optional(v.string()),
    reportHash: v.string(), // SHA-256 hash
    
    // Blockchain integration
    txHash: v.optional(v.string()),
    blockchainVerified: v.boolean(),
    
    // Metadata
    finalizedBy: v.id("users"),
    finalizedAt: v.number(),
    
    // Certificate data
    certificateUrl: v.optional(v.string()),
  }).index("by_institution_month", ["institutionId", "year", "month"])
    .index("by_hash", ["reportHash"]),

  verificationLogs: defineTable({
    reportId: v.id("finalReports"),
    verifiedAt: v.number(),
    verifierIP: v.string(),
    verificationResult: v.boolean(),
    notes: v.optional(v.string()),
  }).index("by_report", ["reportId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
