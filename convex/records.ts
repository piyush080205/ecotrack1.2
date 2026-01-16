import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const submit = mutation({
  args: {
    departmentId: v.id("departments"),
    month: v.number(),
    year: v.number(),
    energyConsumption: v.number(),
    waterUsage: v.number(),
    wasteGenerated: v.number(),
    fuelConsumption: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Validate month and year
    if (args.month < 1 || args.month > 12) {
      throw new Error("Invalid month");
    }
    if (args.year < 2020 || args.year > new Date().getFullYear()) {
      throw new Error("Invalid year");
    }

    // Get department and verify access
    const department = await ctx.db.get(args.departmentId);
    if (!department) throw new Error("Department not found");

    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile || userProfile.institutionId !== department.institutionId) {
      throw new Error("Unauthorized");
    }

    // Check if record already exists and is locked
    const existing = await ctx.db
      .query("monthlyRecords")
      .withIndex("by_department_month", (q) => 
        q.eq("departmentId", args.departmentId)
         .eq("year", args.year)
         .eq("month", args.month)
      )
      .first();

    if (existing && existing.locked) {
      throw new Error("Record is locked and cannot be modified");
    }

    // Validate data ranges (basic outlier detection)
    const validationErrors = [];
    if (args.energyConsumption < 0 || args.energyConsumption > 1000000) {
      validationErrors.push("Energy consumption out of valid range");
    }
    if (args.waterUsage < 0 || args.waterUsage > 10000000) {
      validationErrors.push("Water usage out of valid range");
    }
    if (args.wasteGenerated < 0 || args.wasteGenerated > 100000) {
      validationErrors.push("Waste generated out of valid range");
    }
    if (args.fuelConsumption < 0 || args.fuelConsumption > 100000) {
      validationErrors.push("Fuel consumption out of valid range");
    }

    if (validationErrors.length > 0) {
      throw new Error(`Validation failed: ${validationErrors.join(", ")}`);
    }

    const recordData = {
      departmentId: args.departmentId,
      institutionId: department.institutionId,
      month: args.month,
      year: args.year,
      energyConsumption: args.energyConsumption,
      waterUsage: args.waterUsage,
      wasteGenerated: args.wasteGenerated,
      fuelConsumption: args.fuelConsumption,
      submittedBy: userId,
      submittedAt: Date.now(),
      locked: false,
      validated: true,
      notes: args.notes,
    };

    if (existing) {
      await ctx.db.patch(existing._id, recordData);
      return existing._id;
    } else {
      return await ctx.db.insert("monthlyRecords", recordData);
    }
  },
});

export const listByDepartment = query({
  args: { 
    departmentId: v.id("departments"),
    year: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const department = await ctx.db.get(args.departmentId);
    if (!department) return [];

    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile || userProfile.institutionId !== department.institutionId) {
      return [];
    }

    let query = ctx.db
      .query("monthlyRecords")
      .withIndex("by_department_month", (q) => q.eq("departmentId", args.departmentId));

    if (args.year) {
      query = query.filter((q) => q.eq(q.field("year"), args.year));
    }

    return await query.order("desc").collect();
  },
});

export const listByInstitution = query({
  args: { 
    institutionId: v.id("institutions"),
    month: v.optional(v.number()),
    year: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile || userProfile.institutionId !== args.institutionId) {
      return [];
    }

    let query = ctx.db
      .query("monthlyRecords")
      .withIndex("by_institution_month", (q) => q.eq("institutionId", args.institutionId));

    if (args.year && args.month) {
      query = query.filter((q) => 
        q.and(
          q.eq(q.field("year"), args.year),
          q.eq(q.field("month"), args.month)
        )
      );
    }

    return await query.order("desc").collect();
  },
});
