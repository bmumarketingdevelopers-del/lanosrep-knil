import { z } from "zod";

const httpUrl = z
  .string()
  .trim()
  .url()
  .refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "https:" || protocol === "http:";
    } catch {
      return false;
    }
  }, "Use a valid http or https URL");

const httpsUrl = httpUrl.refine((value) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Use an HTTPS image URL");

const uploadedThumbnailUrl = z
  .string()
  .regex(/^\/api\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/);

const uploadedVideoPreviewUrl = z
  .string()
  .regex(/^\/api\/video-previews\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.mp4$/);

const httpsVideoUrl = z
  .string()
  .trim()
  .url()
  .refine((value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Use an HTTPS video URL");

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

export const profileSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use letters, numbers, and hyphens"),
  name: z.string().trim().min(1).max(80),
  bio: z.string().trim().max(240),
  avatarUrl: z.union([httpsUrl, z.literal("")]).optional(),
  theme: z.enum(["paper", "midnight", "sage"]),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  buttonStyle: z.enum(["solid", "outline"]),
  fontFamily: z.enum(["sans", "serif"]),
});

export const createLinkSchema = z.object({
  title: z.string().trim().min(1).max(80),
  url: httpUrl,
  description: z.string().trim().max(280).optional().default(""),
  thumbnailUrl: z.union([httpsUrl, uploadedThumbnailUrl, z.literal("")]).optional().default(""),
  videoPreviewUrl: z.union([httpsVideoUrl, uploadedVideoPreviewUrl, z.literal("")]).optional().default(""),
  accessLabel: z.string().trim().max(40).optional().default(""),
  kind: z.enum(["LINK", "SOCIAL"]),
  icon: z.string().trim().min(1).max(32),
  newTab: z.boolean(),
});

export const updateLinkSchema = createLinkSchema.partial().extend({
  isEnabled: z.boolean().optional(),
});
