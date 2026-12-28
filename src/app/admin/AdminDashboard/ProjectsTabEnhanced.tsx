// src/app/admin/AdminDashboard/ProjectsTabEnhanced.tsx
"use client";
import { useState, useEffect, useRef } from "react";
import {
  Plus,
  Trash2,
  Save,
  Image as ImageIcon,
  Star,
  ChevronUp,
  ChevronDown,
  Edit2,
} from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { MediaDrawer } from "../components/MediaDrawer";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ErrorDisplay } from "../components/ErrorDisplay";
import { SuccessDisplay } from "../components/SuccessDisplay";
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
    <div className="grid grid-cols-3 gap-6 h-full">
      {/* Projects List */}
      <div className="bg-(--color-panel) border border-(--color-border) rounded-2xl p-4 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-(--color-ink)">Projects</h3>
          <Button onClick={handleCreateNew} variant="primary" size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            New
          </Button>
        </div>

        {/* Category filter tabs */}
        <div className="flex gap-1 mb-3 p-1 bg-(--color-muted-accent) rounded-lg">
          {(["all", "app", "website"] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${
                categoryFilter === cat
                  ? "bg-(--color-panel) text-(--color-ink) shadow-sm"
                  : "text-muted hover:text-(--color-ink)"
              }`}
            >
              {cat === "all" ? "All" : cat === "app" ? "App / Tool" : "Website"}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {projectList
            .filter((p) => categoryFilter === "all" || p.category === categoryFilter)
            .map((project) => (
            <button
              key={project._id}
              onClick={() => {
                setSelectedProject({ ...project, category: project.category });
                setActivePanel("edit");
              }}
              className={`w-full text-left p-3 rounded-lg transition ${
                selectedProject?._id === project._id
                  ? "bg-(--color-foreground) text-(--color-panel)"
                  : "bg-(--color-muted-accent) hover:bg-(--color-surface-hover)"
              }`}
            >
              <p className="font-medium line-clamp-1">{project.title}</p>
              <p className="text-xs opacity-75">{project.category === "app" ? "App / Tool" : "Client Website"}</p>
              {project.featured && <p className="text-xs opacity-75">⭐ Featured</p>}
            </button>
          ))}
        </div>

        {/* Homepage Order button */}
        <button
          onClick={() => setActivePanel(activePanel === "order" ? "edit" : "order")}
          className={`mt-4 w-full p-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            activePanel === "order"
              ? "ring-2 ring-accent bg-accent/10 text-accent"
              : "bg-(--color-muted-accent) hover:bg-(--color-surface-hover) text-muted"
          }`}
        >
          <Star className="w-4 h-4" />
          Homepage Order
        </button>
      </div>

      {/* Right panel */}
      <div className="col-span-2 bg-(--color-panel) border border-(--color-border) rounded-2xl overflow-hidden flex flex-col">
        {saveStatus === "success" && (
          <div className="px-6 pt-4">
            <SuccessDisplay message="Project saved successfully!" onDismiss={() => setSaveStatus(null)} compact />
          </div>
        )}
        {saveStatus === "error" && (
          <div className="px-6 pt-4">
            <ErrorDisplay error={new Error("Failed to save project")} onDismiss={() => setSaveStatus(null)} compact />
          </div>
        )}

        {/* ── HOMEPAGE ORDER PANEL ── */}
        {activePanel === "order" && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="mb-2">
              <h3 className="font-semibold text-ink">Homepage Order</h3>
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
                    <span className="w-7 h-7 flex items-center justify-center rounded-lg bg-accent/10 text-accent text-sm font-bold shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-ink text-sm line-clamp-1">{project.title}</p>
                      <p className="text-xs text-muted capitalize">{project.category}</p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleMove(i, i - 1)}
                        disabled={i === 0}
                        className="size-6"
                        aria-label="Move up"
                      >
                        <ChevronUp className="w-4 h-4 text-muted" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleMove(i, i + 1)}
                        disabled={i === featuredList.length - 1}
                        className="size-6"
                        aria-label="Move down"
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
            {/* Banner header */}
            <div className="flex items-center justify-between px-6 py-4 bg-(--color-muted-accent) shrink-0">
              <div>
                <h2 className="font-bold text-ink">
                  {isCreating ? "New Project" : formData.title || "Untitled"}
                </h2>
                <p className="text-sm text-muted">
                  {formData.category === "app" ? "App / Tool" : "Client Website"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isEditing ? (
                  <>
                    <Button onClick={handleCancel} variant="secondary" size="sm">
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSave}
                      variant="primary"
                      size="sm"
                      className="gap-2"
                      disabled={isSaving}
                    >
                      <Save className="w-4 h-4" />
                      {isSaving ? "Saving..." : "Save"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      onClick={() => setIsEditing(true)}
                      variant="secondary"
                      size="sm"
                      className="gap-2"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </Button>
                    {selectedProject && (
                      <Button
                        onClick={() => setDeleteConfirm(selectedProject._id)}
                        variant="secondary"
                        size="sm"
                        className="text-(--color-danger) hover:text-(--color-danger) hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {formData.image && (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden">
                <Image src={formData.image} alt={formData.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 66vw" />
              </div>
            )}

            <div>
              <label className="block mb-2 text-ink font-medium">Title *</label>
              <Input
                value={formData.title}
                onChange={(e) => { setFormData((p) => ({ ...p, title: e.target.value })); setIsEditing(true); }}
                disabled={!isEditing}
                placeholder="Project title"
              />
            </div>

            <div>
              <label className="block mb-2 text-ink font-medium">Category</label>
              <select
                value={formData.category}
                onChange={(e) => { setFormData({ ...formData, category: e.target.value as Doc<"projects">["category"] }); setIsEditing(true); }}
                disabled={!isEditing}
                className="w-full px-4 py-3 bg-(--color-muted-accent) rounded-xl text-ink focus:ring-2 focus:ring-accent focus:outline-none disabled:opacity-60"
              >
                <option value="app">App / Tool</option>
                <option value="website">Client Website</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 text-ink font-medium">Description *</label>
              <textarea
                value={formData.description}
                onChange={(e) => { setFormData((p) => ({ ...p, description: e.target.value })); setIsEditing(true); }}
                disabled={!isEditing}
                rows={3}
                className="w-full px-4 py-3 bg-(--color-muted-accent) rounded-xl text-ink focus:ring-2 focus:ring-accent focus:outline-none resize-none disabled:opacity-60"
                placeholder="Project description"
              />
            </div>

            <div>
              <label className="block mb-2 text-ink font-medium">
                Features{" "}
                <span className="text-muted font-normal text-sm">(one per line)</span>
              </label>
              <textarea
                value={formData.features}
                onChange={(e) => { setFormData((p) => ({ ...p, features: e.target.value })); setIsEditing(true); }}
                disabled={!isEditing}
                rows={5}
                className="w-full px-4 py-3 bg-(--color-muted-accent) rounded-xl text-ink focus:ring-2 focus:ring-accent focus:outline-none resize-none disabled:opacity-60 font-mono text-sm"
                placeholder={"Offline-friendly and keyboard-navigable\nUndo/redo, rotation/flip, pagination\nBulk crop mirroring across selected images"}
              />
            </div>

            <div>
              <label className="block mb-2 text-ink font-medium">Image</label>
              {isEditing ? (
                <Button onClick={() => setIsMediaDrawerOpen(true)} variant="secondary" className="w-full gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Select Image
                </Button>
              ) : (
                <p className="text-muted text-sm">{formData.image || "No image"}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {([
                { key: "githubUrl", label: "GitHub URL", placeholder: "https://github.com/..." },
                { key: "codebergUrl", label: "Codeberg URL", placeholder: "https://codeberg.org/..." },
                { key: "vercelUrl", label: "Vercel / Live URL", placeholder: "https://..." },
                { key: "customUrl", label: "Custom URL", placeholder: "https://..." },
              ] as const).map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block mb-2 text-ink font-medium text-sm">{label}</label>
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
              <div className="grid grid-cols-3 gap-4">
                {orderFields.map(({ key, label, note, off }) => (
                  <div key={key} className={off ? "opacity-50" : undefined}>
                    <label htmlFor={`project-${key}`} className="block mb-2 text-ink font-medium text-sm">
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
          <div className="flex-1 flex items-center justify-center text-muted">
            <div className="text-center">
              <ImageIcon className="w-12 h-12 mx-auto opacity-40 mb-4" />
              <p>Select a project to view or edit</p>
            </div>
          </div>
        )}
      </div>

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
    </div>
  );
};

export default ProjectsTabEnhanced;
