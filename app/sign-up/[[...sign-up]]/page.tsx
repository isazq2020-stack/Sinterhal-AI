import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function SignUpPage() {
  return (
    <main style={{ position: "relative", display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", backgroundColor: "#09090b" }}>
      <Link
        href="/"
        aria-label="Go back to homepage"
        style={{ position: "absolute", top: 24, left: 24, display: "inline-flex", alignItems: "center", gap: 8, color: "#e4e4e7", textDecoration: "none", fontSize: 14 }}
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Go back to homepage
      </Link>
      <SignUp
        forceRedirectUrl="/dashboard"
      />
    </main>
  );
}
