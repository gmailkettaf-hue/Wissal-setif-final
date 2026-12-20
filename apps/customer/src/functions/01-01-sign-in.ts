import { signInCustomer as signIn } from "../api";

export async function signInCustomer(email: string, password: string): Promise<void> {
  return signIn(email, password);
}