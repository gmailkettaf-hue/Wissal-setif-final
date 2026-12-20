import { signOutCustomer as signOut } from "../api";

export async function signOutCustomer(): Promise<void> {
  await signOut();
}