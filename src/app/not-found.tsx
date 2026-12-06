import { ButtonLink } from "@/components/ui/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="t-title">There is no page here.</h1>
      <p className="t-lead mx-auto mt-3">The link may be old, or mistyped. Your journey is where you left it.</p>
      <div className="mt-6 flex justify-center"><ButtonLink href="/">Go to My Journey</ButtonLink></div>
    </div>
  );
}
