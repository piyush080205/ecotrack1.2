import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

// ERSME Engine - Deterministic calculations
export const calculateERSME = internalMutation({
  args: { recordId: v.id("monthlyRecords") },
  handler: async (ctx, args) => {
    const record = await ctx.db.get(args.recordId);
    if (!record) throw new Error("Record not found");

    const institution = await ctx.db.get(record.institutionId);
    if (!institution) throw new Error("Institution not found");

    // Get historical data for baseline calculation (last 6 months)
    const historicalRecords = await ctx.db
      .query("monthlyRecords")
      .withIndex("by_department_month", (q) => q.eq("departmentId", record.departmentId))
      .filter((q) => 
        q.and(
          q.lt(q.field("submittedAt"), record.submittedAt),
          q.eq(q.field("validated"), true)
        )
      )
      .order("desc")
      .take(6);

    // Calculate baselines (6-month rolling average)
    const energyBaseline = historicalRecords.length > 0 
      ? historicalRecords.reduce((sum, r) => sum + r.energyConsumption, 0) / historicalRecords.length
      : record.energyConsumption;

    const waterBaseline = historicalRecords.length > 0
      ? historicalRecords.reduce((sum, r) => sum + r.waterUsage, 0) / historicalRecords.length
      : record.waterUsage;

    const wasteBaseline = historicalRecords.length > 0
      ? historicalRecords.reduce((sum, r) => sum + r.wasteGenerated, 0) / historicalRecords.length
      : record.wasteGenerated;

    const fuelBaseline = historicalRecords.length > 0
      ? historicalRecords.reduce((sum, r) => sum + r.fuelConsumption, 0) / historicalRecords.length
      : record.fuelConsumption;

    // Calculate variances (Month-over-Month)
    const energyVariance = energyBaseline > 0 ? ((record.energyConsumption - energyBaseline) / energyBaseline) * 100 : 0;
    const waterVariance = waterBaseline > 0 ? ((record.waterUsage - waterBaseline) / waterBaseline) * 100 : 0;
    const wasteVariance = wasteBaseline > 0 ? ((record.wasteGenerated - wasteBaseline) / wasteBaseline) * 100 : 0;
    const fuelVariance = fuelBaseline > 0 ? ((record.fuelConsumption - fuelBaseline) / fuelBaseline) * 100 : 0;

    // Calculate intensities (per student)
    const studentCount = institution.studentCount || 1;
    const energyIntensity = record.energyConsumption / studentCount;
    const waterIntensity = record.waterUsage / studentCount;
    const wasteIntensity = record.wasteGenerated / studentCount;
    const fuelIntensity = record.fuelConsumption / studentCount;

    // Risk flag detection (±20% threshold)
    const riskFlags = [];
    if (Math.abs(energyVariance) > 20) riskFlags.push(`Energy variance: ${energyVariance.toFixed(1)}%`);
    if (Math.abs(waterVariance) > 20) riskFlags.push(`Water variance: ${waterVariance.toFixed(1)}%`);
    if (Math.abs(wasteVariance) > 20) riskFlags.push(`Waste variance: ${wasteVariance.toFixed(1)}%`);
    if (Math.abs(fuelVariance) > 20) riskFlags.push(`Fuel variance: ${fuelVariance.toFixed(1)}%`);

    // Overall score calculation (0-100, lower variance = higher score)
    const avgVariance = (Math.abs(energyVariance) + Math.abs(waterVariance) + Math.abs(wasteVariance) + Math.abs(fuelVariance)) / 4;
    const overallScore = Math.max(0, Math.min(100, 100 - avgVariance));

    // Check if ERSME report already exists
    const existingReport = await ctx.db
      .query("ersmeReports")
      .withIndex("by_record", (q) => q.eq("recordId", args.recordId))
      .first();

    const reportData = {
      recordId: args.recordId,
      institutionId: record.institutionId,
      departmentId: record.departmentId,
      month: record.month,
      year: record.year,
      energyBaseline,
      energyVariance,
      energyIntensity,
      waterBaseline,
      waterVariance,
      waterIntensity,
      wasteBaseline,
      wasteVariance,
      wasteIntensity,
      fuelBaseline,
      fuelVariance,
      fuelIntensity,
      riskFlags,
      overallScore,
      calculatedAt: Date.now(),
    };

    if (existingReport) {
      await ctx.db.patch(existingReport._id, reportData);
      return existingReport._id;
    } else {
      return await ctx.db.insert("ersmeReports", reportData);
    }
  },
});

export const getByRecord = query({
  args: { recordId: v.id("monthlyRecords") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const record = await ctx.db.get(args.recordId);
    if (!record) return null;

    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile || userProfile.institutionId !== record.institutionId) {
      return null;
    }

    return await ctx.db
      .query("ersmeReports")
      .withIndex("by_record", (q) => q.eq("recordId", args.recordId))
      .first();
  },
});

export const generateReport = mutation({
  args: { recordId: v.id("monthlyRecords") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const record = await ctx.db.get(args.recordId);
    if (!record) throw new Error("Record not found");

    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile || userProfile.institutionId !== record.institutionId) {
      throw new Error("Unauthorized");
    }

    // Generate ERSME calculations
    await ctx.runMutation(internal.ersme.calculateERSME, { recordId: args.recordId });

    return { success: true };
  },
});
