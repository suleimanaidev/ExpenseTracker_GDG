import { describe, it, expect } from "vitest";
import { buildNoSpendInsight } from "../utils/monthlyInsight.js";

describe("No-spend monthly insight", () => {
  it("states the zero spend plainly when a budget is set", () => {
    const insight = buildNoSpendInsight({ budget: 50000, currency: "PKR" });

    expect(insight).toContain(
      "You have spent PKR 0 of your PKR 50,000 budget this month.",
    );
    expect(insight).toContain("No top spending category yet");
    expect(insight).toContain("PKR 50,000 remains");
  });

  it("does not invent a category or savings advice with no spending", () => {
    const insight = buildNoSpendInsight({ budget: 50000, currency: "PKR" });

    expect(insight).not.toMatch(/grocer|food|dining|set aside|save [0-9]/i);
    expect(insight).toContain("Recommendation: Record expenses as they happen");
  });

  it("uses the no-budget wording when no monthly budget is set", () => {
    const insight = buildNoSpendInsight({ budget: 0, currency: "USD" });

    expect(insight).toContain("No expenses are recorded this month yet.");
    expect(insight).toContain("No monthly budget is set");
  });

  it("surfaces overdue bills as the urgent recommendation", () => {
    const insight = buildNoSpendInsight({
      budget: 50000,
      currency: "PKR",
      overdueCount: 2,
      overdueTotal: 8400,
    });

    expect(insight).toContain("2 overdue bills totaling PKR 8,400");
    expect(insight).toContain("Recommendation: Review the overdue bills");
  });
});
