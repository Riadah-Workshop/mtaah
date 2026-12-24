import { ContactForm } from "@/components/contact-form";
import { currentUser } from "@/server/session";

export const metadata = { title: "اتصل بنا", description: "راسل فريق متاح لسؤال أو اقتراح أو بلاغ.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const user = await currentUser();
  return (
    <div className="wrap max-w-xl pt-8 md:pt-14">
      <h1 className="text-3xl">اتصل بنا</h1>
      <p className="mt-2 mb-6 text-muted">اكتب لنا سؤالك أو اقتراحك وسنرد على بريدك. للإبلاغ عن إعلان استخدم زر «إبلاغ» في صفحته، فهو أسرع.</p>
      <ContactForm name={user?.name} email={user?.email} />
    </div>
  );
}
