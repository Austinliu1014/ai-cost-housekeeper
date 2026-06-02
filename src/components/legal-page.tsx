import Link from "next/link";

export function LegalPage({ title, sections }: { title: string; sections: Array<[string, string]> }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/" className="text-sm font-semibold text-signal-blue">返回工作台</Link>
      <h1 className="mt-4 text-3xl font-semibold">{title}</h1>
      <div className="mt-6 space-y-4">
        {sections.map(([heading, body]) => (
          <section key={heading} className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <h2 className="text-lg font-semibold">{heading}</h2>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
