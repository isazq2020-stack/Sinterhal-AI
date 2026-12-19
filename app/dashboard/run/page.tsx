import { redirect } from "next/navigation";

export default function RunPageRedirect() {
  redirect("/dashboard/runs");
}
