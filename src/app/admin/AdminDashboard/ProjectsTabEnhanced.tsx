// src/app/admin/AdminDashboard/ProjectsTabEnhanced.tsx
"use client";
import { useState, useEffect, useRef } from "react";
import {
  Plus,
  Image as ImageIcon,
  Star,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { MediaDrawer } from "../components/MediaDrawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  DETAIL_BODY,
  DetailHeader,
  DetailPanel,
  EditActions,
  EmptyDetail,
  EmptyList,
  FilterTabs,
  LIST,
  ListHeader,
  ListPanel,
  ListRow,
  ROW_NOTE,
  SaveStatus,
  Select,
  TwoColumns,
  usePane,
} from "../components/panels";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import Image from "next/image";

interface Project {
  _id: Id<"projects">;
  title: string;
  description: string;
  category: "app" | "website";
  features?: string[];
  image?: string;
  githubUrl?: string;
  codebergUrl?: string;
  vercelUrl?: string;
  customUrl?: string;
  featured: boolean;
  order?: number;
  allOrder?: number;
  homeOrder?: number;
  createdAt: number;
  updatedAt: number;
}

// The order boxes hold text so they can be empty; an empty box means "last".
const orderText = (value?: number) => value?.toString() ?? "";
const orderNumber = (text: string) => {
  const value = parseInt(text, 10);
  return Number.isNaN(value) ? undefined : value;
};

const ProjectsTabEnhanced = () => {
  const projects = useQuery(api.projects.getAll);
  const featuredProjects = useQuery(api.projects.getFeatured);
  const projectList = (projects ?? []) as Project[];
  const featuredList = (featuredProjects ?? []) as Project[];

  const createProject = useSiteMutation(api.projects.create);
  const updateProject = useSiteMutation(api.projects.update);
  const deleteProjectMutation = useSiteMutation(api.projects.deleteProject);
  const toggleFeatured = useSiteMutation(api.projects.toggleFeatured);
  const swapFeaturedOrder = useSiteMutation(api.projects.swapFeaturedOrder);

  const pane = usePane();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isMediaDrawerOpen, setIsMediaDrawerOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"success" | "error" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activePanel, setActivePanel] = useState<"edit" | "order">("edit");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "app" | "website">("all");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "app" as Doc<"projects">["category"],
    features: "",  // newline-separated
    image: "",
    githubUrl: "",
    codebergUrl: "",
    vercelUrl: "",
    customUrl: "",
    featured: false,
    order: "",
    allOrder: "",
    homeOrder: "",
  });

  // Auto-select during render instead of in an effect: setting the selection
  // makes the condition false on the very next pass, so this converges without
  // the extra render (and the flash of nothing selected) an effect would cost.
  if (projectList.length > 0 && !selectedProject && !isCreating) {
    const p = projectList[0];
    setSelectedProject({ ...p, category: p.category });
  }

  // Only reload the form when a DIFFERENT project is selected. Without the id
  // guard, an in-place setSelectedProject (e.g. toggling Featured) re-ran this
  // and wiped the admin's unsaved title/description edits.
  const loadedProjectId = useRef<string | null>(null);
  useEffect(() => {
    if (
      selectedProject &&
      !isCreating &&
      selectedProject._id !== loadedProjectId.current
    ) {
      loadedProjectId.current = selectedProject._id;
      setFormData({
        title: selectedProject.title,
        description: selectedProject.description,
        category: selectedProject.category,
        features: (selectedProject.features ?? []).join("\n"),
        image: selectedProject.image || "",
        githubUrl: selectedProject.githubUrl || "",
        codebergUrl: selectedProject.codebergUrl || "",
        vercelUrl: selectedProject.vercelUrl || "",
        customUrl: selectedProject.customUrl || "",
        featured: selectedProject.featured,
        order: orderText(selectedProject.order),
        allOrder: orderText(selectedProject.allOrder),
        homeOrder: orderText(selectedProject.homeOrder),
      });
      setIsEditing(false);
    }
  }, [selectedProject, isCreating]);

  const handleCreateNew = () => {
    pane.open();
    setIsCreating(true);
    setSelectedProject(null);
    setFormData({
      title: "",
      description: "",
      category: "app",
      features: "",
      image: "",
      githubUrl: "",
      codebergUrl: "",
      vercelUrl: "",
      customUrl: "",
      featured: false,
      order: "",
      allOrder: "",
      homeOrder: "",
    });
    setIsEditing(true);
    setActivePanel("edit");
  };

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.description.trim()) {
      setSaveStatus("error");
      return;
    }

    const featuresArray = formData.features
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean);

    const orders = {
      order: orderNumber(formData.order),
      allOrder: orderNumber(formData.allOrder),
      homeOrder: orderNumber(formData.homeOrder),
    };

    setIsSaving(true);
    try {
      if (isCreating) {
        await createProject({
          title: formData.title,
          description: formData.description,
          category: formData.category,
          features: featuresArray.length > 0 ? featuresArray : undefined,
          image: formData.image || undefined,
          githubUrl: formData.githubUrl || undefined,
          codebergUrl: formData.codebergUrl || undefined,
          vercelUrl: formData.vercelUrl || undefined,
          customUrl: formData.customUrl || undefined,
          featured: formData.featured,
          ...orders,
        });
        setSaveStatus("success");
        setIsCreating(false);
      } else if (selectedProject) {
        // Send emptied fields as "" (not undefined, which never reaches the server),
        // so clearing a link or image in the form actually removes it.
        await updateProject({
          id: selectedProject._id,
          title: formData.title,
          description: formData.description,
          category: formData.category,
          features: featuresArray.length > 0 ? featuresArray : undefined,
          image: formData.image.trim(),
          githubUrl: formData.githubUrl.trim(),
          codebergUrl: formData.codebergUrl.trim(),
          vercelUrl: formData.vercelUrl.trim(),
          customUrl: formData.customUrl.trim(),
          featured: formData.featured,
          // null, not undefined: an emptied box removes the number.
          order: orders.order ?? null,
          allOrder: orders.allOrder ?? null,
          homeOrder: orders.homeOrder ?? null,
        });
        setSaveStatus("success");
      }
      setIsEditing(false);
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (error) {
      console.error("Failed to save project:", error);
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: Id<"projects">) => {
    try {
      await deleteProjectMutation({ id });
      setDeleteConfirm(null);
      if (selectedProject?._id === id) setSelectedProject(null);
      pane.close();
      setSaveStatus("success");
      setTimeout(() => setSaveStatus(null), 3000);
    } catch {
      setSaveStatus("error");
    }
  };

  const handleToggleFeatured = async (_checked?: boolean) => {
    if (!selectedProject) return;
    try {
      const { featured } = await toggleFeatured({ id: selectedProject._id });
      setSelectedProject({ ...selectedProject, featured });
      // Keep the form in step, or the next Save would switch it back.
      setFormData((p) => ({ ...p, featured }));
    } catch (error) {
      console.error("Failed to toggle featured:", error);
      setSaveStatus("error");
    }
  };

  const handleCancel = () => {
    if (isCreating) {
      setIsCreating(false);
      pane.close();
      if (projectList.length > 0) {
        const p = projectList[0];
        setSelectedProject({ ...p, category: p.category });
      }
    } else if (selectedProject) {
      setFormData({
        title: selectedProject.title,
        description: selectedProject.description,
        category: selectedProject.category,
        features: (selectedProject.features ?? []).join("\n"),
        image: selectedProject.image || "",
        githubUrl: selectedProject.githubUrl || "",
        codebergUrl: selectedProject.codebergUrl || "",
        vercelUrl: selectedProject.vercelUrl || "",
        customUrl: selectedProject.customUrl || "",
        featured: selectedProject.featured,
        order: orderText(selectedProject.order),
        allOrder: orderText(selectedProject.allOrder),
        homeOrder: orderText(selectedProject.homeOrder),
      });
    }
    setIsEditing(false);
  };

  const handleMove = async (from: number, to: number) => {
    if (!featuredList[from] || !featuredList[to]) return;
    const moved = [...featuredList];
    [moved[from], moved[to]] = [moved[to], moved[from]];
    try {
      await swapFeaturedOrder({ idA: featuredList[from]._id, idB: featuredList[to]._id });
      // The swap renumbers the list, so the open form needs its new number too.
      const position = moved.findIndex((p) => p._id === selectedProject?._id) + 1;
      if (position > 0) {
        setSelectedProject((p) => p && { ...p, homeOrder: position });
        setFormData((p) => ({ ...p, homeOrder: String(position) }));
      }
    } catch (error) {
      console.error("Failed to reorder:", error);
      setSaveStatus("error");
    }
  };

  const shownProjects = projectList.filter((p) => categoryFilter === "all" || p.category === categoryFilter);
  const isFeatured = selectedProject ? selectedProject.featured : formData.featured;
  const orderFields = [
    {
      key: "homeOrder",
      label: "Homepage order",
      note: isFeatured ? "(featured projects on the homepage)" : "(turn on Featured on home page to use this)",
      off: !isFeatured,
    },
    { key: "allOrder", label: "All work order", note: "(Projects page, All work tab)", off: false },
    {
      key: "order",
      label: formData.category === "app" ? "App projects order" : "Website projects order",
      note: `(Projects page, ${formData.category === "app" ? "App projects" : "Website projects"} tab)`,
      off: false,
    },
  ] as const;

  return (
    <TwoColumns pane={pane} className="lg:h-full">
      <ListPanel label="Projects">
        <ListHeader title="Projects">
          <Button onClick={handleCreateNew} variant="primary" size="sm">
            <Plus className="w-4 h-4" aria-hidden="true" />
            New
          </Button>
        </ListHeader>
        <FilterTabs
          label="Show projects"
          options={[
            { id: "all", label: "All" },
            { id: "app", label: "App / Tool" },
            { id: "website", label: "Website" },
          ]}
          value={categoryFilter}
          onChange={setCategoryFilter}
        />
        <div className={LIST}>
          {shownProjects.length === 0 && <EmptyList>No projects here yet</EmptyList>}
          {shownProjects.map((project) => (
            <ListRow
              key={project._id}
              selected={selectedProject?._id === project._id && !isCreating && activePanel === "edit"}
              onSelect={() => {
                setIsCreating(false);
                setSelectedProject({ ...project, category: project.category });
                setActivePanel("edit");
                pane.open();
              }}
            >
              <span className="flex-1 min-w-0">
                <span className="block font-medium truncate">{project.title}</span>
                <span className={`${ROW_NOTE} block`}>{project.category === "app" ? "App / Tool" : "Client Website"}</span>
              </span>
              {project.featured && <Star className="w-4 h-4 shrink-0 fill-current text-(--color-accent) group-data-selected/row:text-current" aria-label="Featured" />}
            </ListRow>
          ))}
        </div>

        <Button
          variant="secondary"
          className="mt-4 w-full aria-pressed:border-(--color-accent) aria-pressed:text-(--color-accent)"
          aria-pressed={activePanel === "order"}
          onClick={() => {
            setActivePanel(activePanel === "order" ? "edit" : "order");
            if (activePanel !== "order") pane.open();
          }}
        >
          <Star className="w-4 h-4" aria-hidden="true" />
          Homepage Order
        </Button>
      </ListPanel>

      <DetailPanel label="Project" back="All projects">
        <SaveStatus
          status={saveStatus}
          saved="Project saved successfully!"
          error="Failed to save project"
          onDismiss={() => setSaveStatus(null)}
        />

        {/* ── HOMEPAGE ORDER PANEL ── */}
        {activePanel === "order" && (
          <div className={DETAIL_BODY}>
            <div className="mb-2">
              <h3 className="text-base font-semibold text-ink">Homepage Order</h3>
              <p className="text-sm text-muted mt-1">
                Featured projects appear on the homepage in this order. The Projects page has its own order boxes on each project.
              </p>
            </div>

            {featuredList.length === 0 ? (
              <p className="text-muted text-sm">No featured projects yet.</p>
            ) : (
              <div className="space-y-2">
                {featuredList.map((project, i) => (
                  <div
                    key={project._id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-(--color-muted-accent) border border-(--color-border)"
                  >
                    <span className="w-7 h-7 flex items-center justify-center rounded-lg bg-(--color-accent)/10 text-(--color-accent) text-sm font-bold shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-ink text-sm line-clamp-1">{project.title}</p>
                      <p className="text-xs text-muted capitalize">{project.category}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleMove(i, i - 1)}
                        disabled={i === 0}
                        aria-label={`Move ${project.title} up`}
                      >
                        <ChevronUp className="w-4 h-4 text-muted" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleMove(i, i + 1)}
                        disabled={i === featuredList.length - 1}
                        aria-label={`Move ${project.title} down`}
                      >
                        <ChevronDown className="w-4 h-4 text-muted" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-muted pt-2">
              To add or remove a project from featured, select it from the list and turn on Featured on home page.
            </p>
          </div>
        )}

        {/* ── EDIT PANEL ── */}
        {activePanel === "edit" && (selectedProject || isCreating) && (
          <>
            <DetailHeader
              title={isCreating ? "New Project" : formData.title || "Untitled"}
              note={formData.category === "app" ? "App / Tool" : "Client Website"}
            >
              <EditActions
                isEditing={isEditing}
                isSaving={isSaving}
                onEdit={() => setIsEditing(true)}
                onCancel={handleCancel}
                onSave={handleSave}
                onDelete={selectedProject ? () => setDeleteConfirm(selectedProject._id) : undefined}
                deleteLabel="Delete project"
              />
            </DetailHeader>

          <div className={DETAIL_BODY}>
            {formData.image && (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden">
                <Image src={formData.image} alt={formData.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 66vw" />
              </div>
            )}

            <div>
              <label className="block mb-2 text-sm font-medium text-ink">Title *</label>
              <Input
                value={formData.title}
                onChange={(e) => { setFormData((p) => ({ ...p, title: e.target.value })); setIsEditing(true); }}
                disabled={!isEditing}
                placeholder="Project title"
              />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-ink">Category</label>
              <Select
                value={formData.category}
                onChange={(e) => { setFormData({ ...formData, category: e.target.value as Doc<"projects">["category"] }); setIsEditing(true); }}
                disabled={!isEditing}
              >
                <option value="app">App / Tool</option>
                <option value="website">Client Website</option>
              </Select>
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-ink">Description *</label>
              <Textarea
                value={formData.description}
                onChange={(e) => { setFormData((p) => ({ ...p, description: e.target.value })); setIsEditing(true); }}
                disabled={!isEditing}
                rows={3}
                placeholder="Project description"
              />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-ink">
                Features{" "}
                <span className="text-muted font-normal text-sm">(one per line)</span>
              </label>
              <Textarea
                value={formData.features}
                onChange={(e) => { setFormData((p) => ({ ...p, features: e.target.value })); setIsEditing(true); }}
                disabled={!isEditing}
                rows={5}
 className="font-mono"
                placeholder={"Offline-friendly and keyboard-navigable\nUndo/redo, rotation/flip, pagination\nBulk crop mirroring across selected images"}
              />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-ink">Image</label>
              {isEditing ? (
                <Button onClick={() => setIsMediaDrawerOpen(true)} variant="secondary" className="w-full gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Select Image
                </Button>
              ) : (
                <p className="text-muted text-sm break-all">{formData.image || "No image"}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { key: "githubUrl", label: "GitHub URL", placeholder: "https://github.com/..." },
                { key: "codebergUrl", label: "Codeberg URL", placeholder: "https://codeberg.org/..." },
                { key: "vercelUrl", label: "Vercel / Live URL", placeholder: "https://..." },
                { key: "customUrl", label: "Custom URL", placeholder: "https://..." },
              ] as const).map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block mb-2 text-sm font-medium text-ink">{label}</label>
                  <Input
                    value={formData[key]}
                    onChange={(e) => { setFormData((p) => ({ ...p, [key]: e.target.value })); setIsEditing(true); }}
                    disabled={!isEditing}
                    placeholder={placeholder}
                  />
                </div>
              ))}
            </div>

            {/* Featured Toggle */}
            {(selectedProject || isCreating) && (
              <div className="flex items-center justify-between p-4 bg-(--color-muted-accent) rounded-xl">
                <label
                  htmlFor="featured-switch"
                  className="text-ink font-medium flex items-center gap-2 cursor-pointer"
                >
                  <Star className="w-4 h-4" aria-hidden="true" />
                  Featured on home page
                </label>
                {selectedProject ? (
                  <Switch
                    id="featured-switch"
                    checked={selectedProject.featured}
                    onCheckedChange={handleToggleFeatured}
                  />
                ) : (
                  <Switch
                    id="featured-switch"
                    checked={formData.featured}
                    onCheckedChange={(checked) => { setFormData((p) => ({ ...p, featured: checked })); setIsEditing(true); }}
                  />
                )}
              </div>
            )}

            {/* Display order, one box per place a project is listed */}
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:items-end">
                {orderFields.map(({ key, label, note, off }) => (
                  <div key={key} className={off ? "opacity-50" : undefined}>
                    <label htmlFor={`project-${key}`} className="block mb-2 text-sm font-medium text-ink">
                      {label} <span className="block text-muted font-normal text-xs">{note}</span>
                    </label>
                    <Input
                      id={`project-${key}`}
                      type="number"
                      value={formData[key]}
                      onChange={(e) => { setFormData((p) => ({ ...p, [key]: e.target.value })); setIsEditing(true); }}
                      disabled={!isEditing || off}
                      placeholder="Last"
                    />
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Lower numbers come first. Leave a box empty to put the project last.</p>
            </div>

          </div>
          </>
        )}

        {activePanel === "edit" && !selectedProject && !isCreating && (
          <EmptyDetail icon={ImageIcon}>Select a project to view or edit</EmptyDetail>
        )}
      </DetailPanel>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleteConfirm(null)}
          title="Delete Project?"
          onConfirm={() => handleDelete(deleteConfirm as Id<"projects">)}
        />
      )}

      <MediaDrawer
        isOpen={isMediaDrawerOpen}
        onClose={() => setIsMediaDrawerOpen(false)}
        onSelect={(url) => { setFormData((p) => ({ ...p, image: url })); setIsEditing(true); setIsMediaDrawerOpen(false); }}
        title="Select Project Image"
        description="Choose an image for your project"
      />
    </TwoColumns>
  );
};

export default ProjectsTabEnhanced;
