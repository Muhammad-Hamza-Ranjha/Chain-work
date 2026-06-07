import { z } from "zod";

export const CATEGORIES = [
  "Web Development",
  "Mobile Development",
  "UI/UX Design",
  "Graphic Design",
  "Writing & Translation",
  "Video & Animation",
  "Marketing",
  "Data Science",
  "Blockchain & Web3",
  "AI & Machine Learning",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const gigSchema = z
  .object({
    title: z
      .string()
      .min(10, "Title must be at least 10 characters")
      .max(100, "Title is too long"),
    description: z
      .string()
      .min(50, "Describe your service in at least 50 chars")
      .max(2000),
    category: z.enum(CATEGORIES),
    skills: z
      .array(z.string().min(1))
      .min(1, "Add at least one skill")
      .max(10),
    pricingBasic: z.number().min(5, "Minimum $5").max(10000),
    pricingStandard: z.number().min(5).max(10000),
    pricingPremium: z.number().min(5).max(10000),
    deliveryDays: z.number().int().min(1).max(90),
  })
  .refine((d) => d.pricingStandard >= d.pricingBasic, {
    message: "Standard tier must cost at least as much as Basic",
    path: ["pricingStandard"],
  })
  .refine((d) => d.pricingPremium >= d.pricingStandard, {
    message: "Premium tier must cost at least as much as Standard",
    path: ["pricingPremium"],
  });

export type GigInput = z.infer<typeof gigSchema>;
