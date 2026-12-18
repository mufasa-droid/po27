/**
 * Development-only seed script for Personal Growth OS.
 * Refuses to execute in production or without explicit --confirm-dev flag.
 */
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run dev seed when NODE_ENV=production.");
  process.exit(1);
}

if (!process.argv.includes("--confirm-dev")) {
  console.error("Pass --confirm-dev to run the development seed script.");
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !secretKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in environment.",
  );
  process.exit(1);
}

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEV_USERS = [
  {
    email: process.env.DEV_OWNER_EMAIL || "owner@example.local",
    password: process.env.DEV_OWNER_PASSWORD || "DevOwnerPass!2026",
    displayName: "Vision 2027 Owner",
  },
  {
    email: process.env.DEV_SECONDARY_EMAIL || "isolation-check@example.local",
    password: process.env.DEV_SECONDARY_PASSWORD || "DevSecondaryPass!2026",
    displayName: "Isolation Test User",
  },
];

async function seed() {
  const { data: existingList, error: listError } =
    await admin.auth.admin.listUsers();
  if (listError) {
    throw listError;
  }

  for (const candidate of DEV_USERS) {
    const existing = existingList.users.find(
      (u) => u.email?.toLowerCase() === candidate.email.toLowerCase(),
    );

    if (existing) {
      console.log(`Dev user already exists: ${candidate.email}`);
      continue;
    }

    const { data, error } = await admin.auth.admin.createUser({
      email: candidate.email,
      password: candidate.password,
      email_confirm: true,
      user_metadata: { display_name: candidate.displayName },
    });

    if (error) {
      throw error;
    }

    console.log(`Created dev user: ${candidate.email} (${data.user.id})`);
  }
}

seed().catch((error) => {
  console.error("Dev seed failed:", error.message);
  process.exit(1);
});
