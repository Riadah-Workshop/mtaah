import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PAGES, UPDATED } from "@/lib/pages";

type Props = { params: Promise<{ page: string }> };
const find = async (p: Props["params"]) => { const { page } = await p; return PAGES.find((x) => x.slug === page); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await find(params);
  return page ? { title: page.title, description: page.intro, alternates: { canonical: `/${page.slug}` } } : {};
}

export default async function InfoPage({ params }: Props) {
  const page = await find(params);
  if (!page) notFound();
  return (
    <article className="wrap max-w-3xl pt-8 md:pt-14">
      <h1 className="text-3xl md:text-4xl">{page.title}</h1>
      <p className="mt-3 text-lg text-muted">{page.intro}</p>
      {page.sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-xl">{s.h}</h2>
          {s.p && <p className="mt-2">{s.p}</p>}
          {s.list && <ul className="mt-2 list-disc space-y-1.5 ps-6 marker:text-brand">{s.list.map((x) => <li key={x}>{x}</li>)}</ul>}
        </section>
      ))}
      <p className="mt-10 border-t pt-4 text-sm text-muted">آخر تحديث: {UPDATED}</p>
    </article>
  );
}
