import { signOut } from "firebase/auth";
import { customerAuth } from "../firebase";

export async function signOutCustomer() {
  await signOut(customerAuth);
}