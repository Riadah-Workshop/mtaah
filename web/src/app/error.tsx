"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <h1 className="text-3xl">تعطّل شيء لدينا</h1>
        <p className="mt-2 text-muted">المشكلة من جهتنا لا من جهازك. حاول مرة أخرى بعد لحظات.</p>
        <button type="button" onClick={reset} className="btn btn-fill mt-6">حاول مرة أخرى</button>
      </div>
    </main>
  );
}
