import { useEffect, useState, type FormEvent } from "react";
import { getCustomerSession, signUpCustomer, type CustomerAuthUser } from "./api";
import { signInCustomer } from "./functions/01-01-sign-in";
import { ensureCustomerProfile } from "./functions/01-02-ensure-customer-profile";
import { updateCustomerProfile } from "./functions/01-03-update-customer-profile";
import { signOutCustomer } from "./functions/01-19-sign-out";
import CustomerWorkspace from "./CustomerWorkspace";

type CustomerProfile = { displayName?: string; phoneNumber?: string };

export default function CustomerApp() {
  const [user, setUser] = useState<CustomerAuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  async function refreshSession() {
    setAuthReady(false);
    try {
      const nextUser = await getCustomerSession();
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setName("");
        setPhone("");
        return;
      }
      setProfileLoading(true);
      const profile = await ensureCustomerProfile(nextUser) as CustomerProfile;
      setName(profile.displayName || nextUser.name || "");
      setPhone(profile.phoneNumber || "");
    } catch (error) {
      setAuthReady(true);
      throw error;
    } finally {
      setProfileLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const nextUser = await getCustomerSession();
        if (!active) return;
        setUser(nextUser);
        setAuthReady(true);
        if (!nextUser) return;
        setProfileLoading(true);
        const profile = await ensureCustomerProfile(nextUser) as CustomerProfile;
        if (!active) return;
        setName(profile.displayName || nextUser.name || "");
        setPhone(profile.phoneNumber || "");
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : "تعذر تحميل الحساب.");
          setMessageType("error");
          setAuthReady(true);
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await signInCustomer(email, password);
      setPassword("");
      await refreshSession();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تسجيل الدخول.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setMessage("كلمتا المرور غير متطابقتين.");
      setMessageType("error");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await signUpCustomer(name, email, password);
      setPassword("");
      setConfirmPassword("");
      await refreshSession();
      setMessage("تم إنشاء حسابك بنجاح.");
      setMessageType("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر إنشاء الحساب.");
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
      await updateCustomerProfile(user.id, { displayName: name, phoneNumber: phone });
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
      setUser(null);
      setName("");
      setPhone("");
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
        <h1>{user ? "ملفي الشخصي" : authMode === "sign-up" ? "إنشاء حساب عميل" : "مرحباً بعودتك"}</h1>
        <p className="muted">{user ? "حدّث معلومات التواصل الخاصة بك." : authMode === "sign-up" ? "أنشئ حسابك للبدء في استخدام وصال." : "سجّل الدخول للوصول إلى حسابك."}</p>
        {!user ? <>
          <form onSubmit={authMode === "sign-up" ? handleSignUp : handleSignIn}>
            {authMode === "sign-up" && <label>الاسم الكامل<input autoComplete="name" value={name} onChange={event => setName(event.target.value)} required maxLength={100} disabled={busy} /></label>}
            <label>البريد الإلكتروني<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required disabled={busy} /></label>
            <label>كلمة المرور<input type="password" autoComplete={authMode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={event => setPassword(event.target.value)} required minLength={authMode === "sign-up" ? 8 : undefined} disabled={busy} /></label>
            {authMode === "sign-up" && <label>تأكيد كلمة المرور<input type="password" autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required minLength={8} disabled={busy} /></label>}
            <button type="submit" disabled={busy}>{busy ? "يرجى الانتظار..." : authMode === "sign-up" ? "إنشاء الحساب" : "تسجيل الدخول"}</button>
          </form>
          <button type="button" className="secondary" onClick={() => { setAuthMode(authMode === "sign-in" ? "sign-up" : "sign-in"); setMessage(""); }} disabled={busy}>
            {authMode === "sign-in" ? "ليس لديك حساب؟ إنشاء حساب جديد" : "لديك حساب بالفعل؟ تسجيل الدخول"}
          </button>
        </> : profileLoading ? <p className="muted" role="status">جارٍ تحميل الملف الشخصي...</p> : <>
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
    {user && authReady && <CustomerWorkspace userId={user.id} />}
    <footer>وصال — منصة الخدمات والحرفيين</footer>
  </main>;
}
