import { useEffect, useState, type FormEvent } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { customerAuth, customerDb, customerProfilesCollection } from "./firebase";
import { signInCustomer } from "./functions/01-01-sign-in";
import { ensureCustomerProfile } from "./functions/01-02-ensure-customer-profile";
import { updateCustomerProfile } from "./functions/01-03-update-customer-profile";
import { signOutCustomer } from "./functions/01-19-sign-out";

export default function CustomerApp() {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => onAuthStateChanged(customerAuth, async (nextUser) => {
    setUser(nextUser);
    setMessage("");
    if (!nextUser) { setName(""); setPhone(""); return; }
    try {
      await ensureCustomerProfile(nextUser);
      const profile = await getDoc(doc(customerDb, customerProfilesCollection, nextUser.uid));
      setName(profile.data()?.displayName ?? nextUser.displayName ?? "");
      setPhone(profile.data()?.phoneNumber ?? nextUser.phoneNumber ?? "");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تحميل الملف الشخصي."); }
  }), []);

  async function handleSignIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { await signInCustomer(email, password); }
    catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تسجيل الدخول."); }
    finally { setBusy(false); }
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault(); if (!user) return; setBusy(true); setMessage("");
    try { await updateCustomerProfile(user.uid, { displayName: name, phoneNumber: phone }); setMessage("تم تحديث بياناتك."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تحديث الملف."); }
    finally { setBusy(false); }
  }

  async function handleSignOut() {
    setBusy(true); setMessage("");
    try { await signOutCustomer(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تسجيل الخروج."); }
    finally { setBusy(false); }
  }

  return <main className="shell">
    <header className="brand"><span className="mark">و</span><div><strong>وصال</strong><small>حساب العميل</small></div></header>
    <section className="panel">
      <h1>{user ? "ملفي الشخصي" : "مرحباً بعودتك"}</h1>
      <p className="muted">{user ? "حدّث معلومات التواصل الخاصة بك." : "سجّل الدخول للوصول إلى حسابك."}</p>
      {!user ? <form onSubmit={handleSignIn}>
        <label>البريد الإلكتروني<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label>كلمة المرور<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
        <button disabled={busy}>{busy ? "يرجى الانتظار..." : "تسجيل الدخول"}</button>
      </form> : <>
        <div className="account"><span className="avatar">{(name || user.email || "ع").slice(0,1)}</span><span>{user.email}</span></div>
        <form onSubmit={handleSave}>
          <label>الاسم الكامل<input value={name} onChange={e => setName(e.target.value)} required /></label>
          <label>رقم الهاتف<input type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label>
          <button disabled={busy}>{busy ? "يرجى الانتظار..." : "حفظ التغييرات"}</button>
        </form>
        <button className="secondary" onClick={handleSignOut} disabled={busy}>تسجيل الخروج</button>
      </>}
      {message && <p className="message" role="status">{message}</p>}
    </section>
    <footer>وصال — منصة الخدمات والحرفيين</footer>
  </main>;
}