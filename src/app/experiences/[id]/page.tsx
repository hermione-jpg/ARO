"use client";

import { notFound, useParams } from "next/navigation";
import { EmptyState, ButtonLink, Ready } from "@/components/ui/ui";
import { Runner } from "@/components/experiences/Runner";
import { useAro } from "@/lib/store";
import { EXPERIENCE_BY_ID } from "@/lib/data/content";
import type { ExperienceId } from "@/lib/types";

export default function ExperiencePage() {
  const { id } = useParams<{ id: string }>();
  if (!(id in EXPERIENCE_BY_ID)) notFound();
  return (
    <Ready>
      <Gate id={id as ExperienceId} />
    </Ready>
  );
}

function Gate({ id }: { id: ExperienceId }) {
  const { state } = useAro();
  if (!state.idea.confirmed) {
    return (
      <EmptyState
        title="Start with your idea"
        body="The experiences use your idea as their backdrop, so ARO needs a few words about it first. It takes about two minutes."
        action={<ButtonLink href="/start">Name your idea</ButtonLink>}
      />
    );
  }
  return <Runner id={id} />;
}
