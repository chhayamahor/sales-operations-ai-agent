"use client";

import { useParams } from "next/navigation";
import { OpportunityDesk } from "@/components/opportunity-desk";

export default function OpportunityPage() {
  const params = useParams<{ id: string }>();
  return <OpportunityDesk code={params.id} />;
}
