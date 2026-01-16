import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const create = mutation({
  args: {
    name: v.string(),
    code: v.string(),
    address: v.string(),
    studentCount: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if institution code already exists
    const existing = await ctx.db
      .query("institutions")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .first();
    
    if (existing) {
      throw new Error("Institution code already exists");
    }

    const institutionId = await ctx.db.insert("institutions", {
      ...args,
      createdAt: Date.now(),
    });

    // Create admin user profile
    await ctx.db.insert("userProfiles", {
      userId,
      role: "admin",
      institutionId,
      fullName: "System Admin",
      createdAt: Date.now(),
    });

    return institutionId;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile) return [];

    if (userProfile.role === "admin") {
      return await ctx.db.query("institutions").collect();
    }

    const institution = await ctx.db.get(userProfile.institutionId);
    return institution ? [institution] : [];
  },
});

export const getById = query({
  args: { id: v.id("institutions") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});
