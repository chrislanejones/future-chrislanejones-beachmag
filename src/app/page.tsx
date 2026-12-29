import { getPageSEO } from "@/lib/seo";
import { BeachmagShell } from "@/components/beachmag/shell";
import { CoastalArt } from "@/components/beachmag/coastal-art";
import { easternDay } from "@/components/beachmag/events";
import { JournalHero } from "@/components/beachmag/journal-hero";
import { FeaturedProjects } from "@/components/beachmag/featured-projects";
import { BeachOffline } from "@/components/beachmag/beach-offline";
import { ToolGallery } from "@/components/beachmag/tool-gallery";
import { Sandbox } from "@/components/beachmag/sandbox/sandbox";
import { getProjects } from "@/lib/projects-server";

export const revalidate = 86400; // once a day; admin saves refresh it at once (api/revalidate)
export async function generateMetadata() {
  return await getPageSEO("/");
}

export default async function Home() {
  // Read on the server so the project cards link to their pages on first paint.
  const projects = await getProjects();
  return (
    <BeachmagShell>
      <CoastalArt>
        <JournalHero madeOn={easternDay(new Date())} />
        <FeaturedProjects initialRows={projects} />
        <BeachOffline />
        <ToolGallery />
      </CoastalArt>
      <Sandbox />
    </BeachmagShell>
  );
}
