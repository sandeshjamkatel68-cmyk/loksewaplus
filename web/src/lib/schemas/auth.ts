import { z } from "zod";

const thirteenYearsAgo = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 13);
  return d;
};

// Spec (initialplan.md §4.1): min 8 chars, at least one number, no
// symbol requirement — that just drives people to write passwords down.
const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/\d/, "Password must contain at least one number");

export const signUpSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    dob: z
      .string()
      .min(1, "Date of birth is required")
      .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date")
      .refine((v) => new Date(v) <= thirteenYearsAgo(), "You must be at least 13 years old"),
    email: z.email("Enter a valid email address"),
    phone: z
      .string()
      .trim()
      .regex(/^9\d{9}$/, "Enter a valid 10-digit mobile number (e.g. 98XXXXXXXX)"),
    password: passwordSchema,
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, { error: "You must accept the Terms and Privacy Policy" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

const PHONE_RE = /^9\d{9}$/;

export const signInSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your email or phone number")
    .refine((v) => z.email().safeParse(v).success || PHONE_RE.test(v), {
      message: "Enter a valid email address or 10-digit phone number",
    }),
  password: z.string().min(1, "Password is required"),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
