import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const finalize = mutation({
  args: {
    institutionId: v.id("institutions"),
    month: v.number(),
    year: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify admin access
    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userProfile || userProfile.role !== "admin" || userProfile.institutionId !== args.institutionId) {
      throw new Error("Unauthorized - Admin access required");
    }

    // Check if already finalized
    const existing = await ctx.db
      .query("finalReports")
      .withIndex("by_institution_month", (q) => 
        q.eq("institutionId", args.institutionId)
         .eq("year", args.year)
         .eq("month", args.month)
      )
      .first();

    if (existing) {
      throw new Error("Report already finalized for this month");
    }

    // Get all records for the month
    const records = await ctx.db
      .query("monthlyRecords")
      .withIndex("by_institution_month", (q) => 
        q.eq("institutionId", args.institutionId)
         .eq("year", args.year)
         .eq("month", args.month)
      )
      .collect();

    if (records.length === 0) {
      throw new Error("No records found for this month");
    }

    // Get all ERSME reports
    const ersmeReports = [];
    for (const record of records) {
      const ersmeReport = await ctx.db
        .query("ersmeReports")
        .withIndex("by_record", (q) => q.eq("recordId", record._id))
        .first();
      
      if (ersmeReport) {
        ersmeReports.push({
          ...ersmeReport,
          recordData: record,
        });
      }
    }

    // Create consolidated ERSME JSON
    const ersmeData = {
      institutionId: args.institutionId,
      month: args.month,
      year: args.year,
      generatedAt: Date.now(),
      totalRecords: records.length,
      departments: ersmeReports.map(report => ({
        departmentId: report.departmentId,
        metrics: {
          energy: {
            consumption: report.recordData.energyConsumption,
            baseline: report.energyBaseline,
            variance: report.energyVariance,
            intensity: report.energyIntensity,
          },
          water: {
            usage: report.recordData.waterUsage,
            baseline: report.waterBaseline,
            variance: report.waterVariance,
            intensity: report.waterIntensity,
          },
          waste: {
            generated: report.recordData.wasteGenerated,
            baseline: report.wasteBaseline,
            variance: report.wasteVariance,
            intensity: report.wasteIntensity,
          },
          fuel: {
            consumption: report.recordData.fuelConsumption,
            baseline: report.fuelBaseline,
            variance: report.fuelVariance,
            intensity: report.fuelIntensity,
          },
        },
        riskFlags: report.riskFlags,
        overallScore: report.overallScore,
      })),
      institutionSummary: {
        averageScore: ersmeReports.reduce((sum, r) => sum + r.overallScore, 0) / ersmeReports.length,
        totalRiskFlags: ersmeReports.reduce((sum, r) => sum + r.riskFlags.length, 0),
        totalEnergyConsumption: records.reduce((sum, r) => sum + r.energyConsumption, 0),
        totalWaterUsage: records.reduce((sum, r) => sum + r.waterUsage, 0),
        totalWasteGenerated: records.reduce((sum, r) => sum + r.wasteGenerated, 0),
        totalFuelConsumption: records.reduce((sum, r) => sum + r.fuelConsumption, 0),
      },
    };

    const ersmeJSON = JSON.stringify(ersmeData, null, 2);
    
    // Generate SHA-256 hash
    const encoder = new TextEncoder();
    const data = encoder.encode(ersmeJSON);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const reportHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Lock all records for this month
    for (const record of records) {
      await ctx.db.patch(record._id, { locked: true });
    }

    // Create final report
    const reportId = await ctx.db.insert("finalReports", {
      institutionId: args.institutionId,
      month: args.month,
      year: args.year,
      ersmeJSON,
      reportHash,
      blockchainVerified: false,
      finalizedBy: userId,
      finalizedAt: Date.now(),
    });

    return { reportId, reportHash };
  },
});

export const getByInstitution = query({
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
      .query("finalReports")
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

export const verify = mutation({
  args: { reportHash: v.string() },
  handler: async (ctx, args) => {
    const report = await ctx.db
      .query("finalReports")
      .withIndex("by_hash", (q) => q.eq("reportHash", args.reportHash))
      .first();

    if (!report) {
      return { valid: false, error: "Report not found" };
    }

    // Recompute hash to verify integrity
    const encoder = new TextEncoder();
    const data = encoder.encode(report.ersmeJSON);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const computedHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    const valid = computedHash === args.reportHash;

    // Log verification attempt
    await ctx.db.insert("verificationLogs", {
      reportId: report._id,
      verifiedAt: Date.now(),
      verifierIP: "unknown", // Would be populated from request in real implementation
      verificationResult: valid,
    });

    return {
      valid,
      report: valid ? {
        institutionId: report.institutionId,
        month: report.month,
        year: report.year,
        finalizedAt: report.finalizedAt,
        blockchainVerified: report.blockchainVerified,
        txHash: report.txHash,
      } : null,
    };
  },
});

// AI Commentary Generation (using bundled OpenAI)
export const generateAICommentary = action({
  args: { reportId: v.id("finalReports") },
  handler: async (ctx, args) => {
    const report = await ctx.runQuery(api.reports.getById, { id: args.reportId });
    if (!report) throw new Error("Report not found");

    const ersmeData = JSON.parse(report.ersmeJSON);
    
    // Use bundled OpenAI for AI commentary
    const openai = new (await import("openai")).default({
      baseURL: process.env.CONVEX_OPENAI_BASE_URL,
      apiKey: process.env.CONVEX_OPENAI_API_KEY,
    });

    const prompt = `Generate a professional NAAC-style audit commentary for this environmental sustainability report. Focus on trends, risk analysis, and recommendations. Do not invent numbers - only interpret the provided data.

ERSME Data Summary:
- Institution: ${ersmeData.institutionId}
- Period: ${ersmeData.month}/${ersmeData.year}
- Departments: ${ersmeData.totalRecords}
- Average Score: ${ersmeData.institutionSummary.averageScore.toFixed(1)}/100
- Total Risk Flags: ${ersmeData.institutionSummary.totalRiskFlags}

Key Metrics:
- Energy: ${ersmeData.institutionSummary.totalEnergyConsumption} kWh
- Water: ${ersmeData.institutionSummary.totalWaterUsage} L
- Waste: ${ersmeData.institutionSummary.totalWasteGenerated} kg
- Fuel: ${ersmeData.institutionSummary.totalFuelConsumption} L

Provide analysis in 3 sections: Trend Analysis, Risk Assessment, Recommendations.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4.1-nano",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 800,
    });

    const commentary = response.choices[0].message.content;

    // Update report with AI commentary
    await ctx.runMutation(api.reports.updateCommentary, {
      reportId: args.reportId,
      commentary: commentary || "AI commentary generation failed",
    });

    return commentary;
  },
});

export const updateCommentary = mutation({
  args: {
    reportId: v.id("finalReports"),
    commentary: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.reportId, {
      aiCommentary: args.commentary,
    });
  },
});

export const getById = query({
  args: { id: v.id("finalReports") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});
