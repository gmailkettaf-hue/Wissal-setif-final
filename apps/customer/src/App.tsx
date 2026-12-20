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
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(customerAuth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setMessage("");
      setAuthReady(true);

      if (!nextUser) {
        setName("");
        setPhone("");
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      try {
        await ensureCustomerProfile(nextUser);
        const profile = await getDoc(doc(customerDb, customerProfilesCollection, nextUser.uid));
        if (!active || customerAuth.currentUser?.uid !== nextUser.uid) return;
        setName(profile.data()?.displayName ?? nextUser.displayName ?? "");
        setPhone(profile.data()?.phoneNumber ?? nextUser.phoneNumber ?? "");
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : "تعذر تحميل الملف الشخصي.");
          setMessageType("error");
        }
      } finally {
        if (active && customerAuth.currentUser?.uid === nextUser.uid) setProfileLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await signInCustomer(email, password);
      setPassword("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تسجيل الدخول.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    setMessage("");
    try {
      await updateCustomerProfile(user.uid, { displayName: name, phoneNumber: phone });
      setMessage("تم تحديث بياناتك بنجاح.");
      setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحديث الملف.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setMessage("");
    try {
      await signOutCustomer();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تسجيل الخروج.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  return <main className="shell" dir="rtl">
    <header className="brand"><span className="mark">و</span><div><strong>وصال</strong><small>حساب العميل</small></div></header>
    <section className="panel" aria-busy={!authReady || profileLoading || busy}>
      {!authReady ? <p className="muted" role="status">جارٍ التحقق من الجلسة...</p> : <>
        <h1>{user ? "ملفي الشخصي" : "مرحباً بعودتك"}</h1>
        <p className="muted">{user ? "حدّث معلومات التواصل الخاصة بك." : "سجّل الدخول للوصول إلى حسابك."}</p>
        {!user ? <form onSubmit={handleSignIn}>
          <label>البريد الإلكتروني<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required disabled={busy} /></label>
          <label>كلمة المرور<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required disabled={busy} /></label>
          <button type="submit" disabled={busy}>{busy ? "يرجى الانتظار..." : "تسجيل الدخول"}</button>
        </form> : profileLoading ? <p className="muted" role="status">جارٍ تحميل الملف الشخصي...</p> : <>
          <div className="account"><span className="avatar">{(name || user.email || "ع").slice(0, 1)}</span><span>{user.email}</span></div>
          <form onSubmit={handleSave}>
            <label>الاسم الكامل<input value={name} onChange={event => setName(event.target.value)} required maxLength={100} disabled={busy} /></label>
            <label>رقم الهاتف<input type="tel" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} maxLength={30} disabled={busy} /></label>
            <button type="submit" disabled={busy}>{busy ? "يرجى الانتظار..." : "حفظ التغييرات"}</button>
          </form>
          <button type="button" className="secondary" onClick={handleSignOut} disabled={busy}>تسجيل الخروج</button>
        </>}
      </>}
      {message && <p className={`message ${messageType}`} role={messageType === "error" ? "alert" : "status"}>{message}</p>}
    </section>
    <footer>وصال — منصة الخدمات والحرفيين</footer>
  </main>;
}
