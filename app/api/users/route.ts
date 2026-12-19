import { eq } from "drizzle-orm";
import { currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db, users } from "@/db";

export async function POST() {
  try {
    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress;

    if (!user || !email) {
      return NextResponse.json({ error: "Sign in with an email address first." }, { status: 401 });
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database is not configured. Set DATABASE_URL." }, { status: 503 });
    }

    const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existingUser) return NextResponse.json(existingUser);

    const [newUser] = await db
      .insert(users)
      .values({ name: user.firstName, email })
      .onConflictDoNothing({ target: users.email })
      .returning();

    // Another request may have created the account at the same time.
    if (newUser) return NextResponse.json(newUser, { status: 201 });

    const [createdUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (createdUser) return NextResponse.json(createdUser);

    return NextResponse.json({ error: "Could not create the user record." }, { status: 500 });
  } catch (error) {
    console.error("Failed to authenticate or load/create the user record:", error);
    return NextResponse.json(
      { error: "Could not load your profile. Check the server logs for the Clerk or database connection error." },
      { status: 503 },
    );
  }
}
