import { CoastalPageShell } from "@/components/coastal/page-shell";
import { getPageSEO } from "@/lib/seo";
import DesignTheory from "./DesignTheory";

export const revalidate = 86400; // once a day; admin saves refresh it at once (api/revalidate)

export async function generateMetadata() {
  return await getPageSEO("/design-theory");
}

export default function DesignTheoryPage() {
  return (
    <CoastalPageShell>
      <DesignTheory />
    </CoastalPageShell>
  );
}
