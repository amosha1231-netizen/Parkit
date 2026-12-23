import Link from "next/link";
import { redirect } from "next/navigation";
import { repo } from "@/lib/repo";
import { signOut } from "../actions";
import { DeleteAccountForm } from "@/components/DeleteAccountForm";

export const metadata = { title: "החשבון שלי · Parkit" };

export default async function AccountPage() {
  const user = await repo.currentUser();
  if (!user) redirect("/login?next=/account");
  return (
    <div className="stack">
      <section className="panel" style={{ maxWidth: 520 }}>
        <h2>החשבון שלי</h2>
        <p className="meta" style={{ margin: 0 }} dir="ltr">{user.email}</p>
        <div className="row">
          <form action={signOut}><button className="ghost" type="submit">התנתקות</button></form>
          <Link className="ghost" href="/privacy">מדיניות פרטיות</Link>
        </div>
      </section>
      <DeleteAccountForm />
    </div>
  );
}
