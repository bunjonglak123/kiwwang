import "server-only";
import { redirect } from "next/navigation";
import { requireUser } from "./session";
import { shopByOwner } from "./shops";

/** Signed-in owner with a shop; otherwise redirect to sign-in or shop setup. */
export async function requireShop(path = "/dashboard") {
  const user = await requireUser(path);
  const shop = await shopByOwner(user.id);
  if (!shop) redirect("/dashboard/new");
  return { user, shop };
}
