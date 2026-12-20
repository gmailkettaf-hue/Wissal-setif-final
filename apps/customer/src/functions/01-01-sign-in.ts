import { signInWithEmailAndPassword } from "firebase/auth";
import { customerAuth } from "../firebase";

export async function signInCustomer(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) throw new Error("أدخل البريد الإلكتروني وكلمة المرور.");
  return signInWithEmailAndPassword(customerAuth, normalizedEmail, password);
}