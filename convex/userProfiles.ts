import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const currentUserProfile = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile) {
      return null;
    }

    // Get institution data
    const institution = await ctx.db.get(userProfile.institutionId);
    
    // Get department data if applicable
    let department = null;
    if (userProfile.departmentId) {
      department = await ctx.db.get(userProfile.departmentId);
    }

    return {
      ...userProfile,
      institution: institution ? {
        name: institution.name,
        code: institution.code,
      } : null,
      department: department ? {
        name: department.name,
        code: department.code,
      } : null,
    };
  },
});
