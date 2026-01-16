import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const create = mutation({
  args: {
    name: v.string(),
    code: v.string(),
    institutionId: v.id("institutions"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user has admin access to this institution
    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile || userProfile.role !== "admin" || userProfile.institutionId !== args.institutionId) {
      throw new Error("Unauthorized");
    }

    return await ctx.db.insert("departments", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const listByInstitution = query({
  args: { institutionId: v.id("institutions") },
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

    return await ctx.db
      .query("departments")
      .withIndex("by_institution", (q) => q.eq("institutionId", args.institutionId))
      .collect();
  },
});
