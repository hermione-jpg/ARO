"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/ui";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="t-title">That screen did not load.</h1>
      <p className="t-lead mx-auto mt-3">Something broke while drawing this page. Your saved progress is safe in this browser. Try again, and if it keeps happening, go back to your journey.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" onClick={() => { window.location.href = "/"; }}>Go to My Journey</Button>
      </div>
    </div>
  );
}
