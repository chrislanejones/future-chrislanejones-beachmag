"use client";

import React, { useState } from "react";
import {
  Plus,
  Calendar,
} from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import { Id, Doc } from "../../../../convex/_generated/dataModel";
import { ErrorDisplay } from "../components/ErrorDisplay";
import { SuccessDisplay } from "../components/SuccessDisplay";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DETAIL_BODY,
  DetailHeader,
  DetailPanel,
  EditActions,
  EmptyDetail,
  EmptyList,
  LIST,
  ListHeader,
  ListPanel,
  ListRow,
  ROW_NOTE,
  TwoColumns,
  usePane,
} from "../components/panels";
import { useReorder } from "../components/useReorder";
import { ConfirmDialog } from "@/components/ui/dialog";
import { ResumeFilesPanel } from "../components/ResumeFilesPanel";
import { CAREER_ICONS, getCareerIcon } from "@/lib/career-icons";

// Derived from the Convex schema (SSOT) instead of a hand-rolled shape.
type CareerEvent = Doc<"careerTimeline">;

const VALID_ICONS = Object.keys(CAREER_ICONS);

const CareerTimelineTabEnhanced = () => {
  // Keep the raw result: undefined means Convex is still loading.
  const eventsQuery = useQuery(api.careerTimeline.getAllEvents);
  const events = eventsQuery ?? [];
  const addEvent = useSiteMutation(api.careerTimeline.addEvent);
  const updateEvent = useSiteMutation(api.careerTimeline.updateEvent);
  const deleteEvent = useSiteMutation(api.careerTimeline.deleteEvent);
  const reorderEvents = useSiteMutation(api.careerTimeline.reorderEvents);

  const pane = usePane();
  const [selectedEvent, setSelectedEvent] = useState<CareerEvent | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    year: "",
    title: "",
    description: "",
    location: "",
    iconName: "Briefcase",
  });

  // Auto-select during render instead of in an effect: setting the selection
  // makes the condition false on the very next pass, so this converges without
  // the extra render (and the flash of nothing selected) an effect would cost.
  if (events.length > 0 && !selectedEvent && !isCreating) {
    setSelectedEvent(events[0] as CareerEvent);
  }

  // Update form when event is selected
  // Reload the form only when a DIFFERENT record is selected. Guarding on the
  // id (rather than the object) stops a Convex refresh from re-running this and
  // wiping unsaved edits, and doing it in render avoids a stale first paint.
  const [loadedEventId, setLoadedEventId] = useState<string | null>(null);
  if (selectedEvent && !isCreating && selectedEvent._id !== loadedEventId) {
    setLoadedEventId(selectedEvent._id);
    setFormData({
      year: selectedEvent.year,
      title: selectedEvent.title,
      description: selectedEvent.description,
      location: selectedEvent.location || "",
      iconName: selectedEvent.iconName,
    });
    setIsEditing(false);
  }

  const handleCreateNew = () => {
    pane.open();
    setIsCreating(true);
    setSelectedEvent(null);
    setFormData({
      year: new Date().getFullYear().toString(),
      title: "",
      description: "",
      location: "",
      iconName: "Briefcase",
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (isCreating) {
        await addEvent({
          year: formData.year,
          title: formData.title,
          description: formData.description,
          location: formData.location || undefined,
          iconName: formData.iconName,
          order: events.length,
        });
        setSuccess("Event created successfully!");
        setIsCreating(false);
      } else if (selectedEvent) {
        await updateEvent({
          id: selectedEvent._id,
          year: formData.year,
          title: formData.title,
          description: formData.description,
          location: formData.location || undefined,
          iconName: formData.iconName,
          order: selectedEvent.order,
        });
        setSuccess("Event updated successfully!");
      }
      setIsEditing(false);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to save event"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: Id<"careerTimeline">) => {
    try {
      await deleteEvent({ id });
      setSuccess("Event deleted successfully!");
      setDeleteConfirm(null);
      if (selectedEvent?._id === id) {
        setSelectedEvent(null);
        pane.close();
      }
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to delete event")
      );
    }
  };

  const handleCancel = () => {
    if (isCreating) {
      setIsCreating(false);
      pane.close();
      if (events.length > 0) {
        setSelectedEvent(events[0] as CareerEvent);
      }
    } else if (selectedEvent) {
      setFormData({
        year: selectedEvent.year,
        title: selectedEvent.title,
        description: selectedEvent.description,
        location: selectedEvent.location || "",
        iconName: selectedEvent.iconName,
      });
    }
    setIsEditing(false);
  };

  // Sort events by order
  const sortedEvents = [...events].sort((a, b) => a.order - b.order);

  const drag = useReorder(sortedEvents.map((e) => e._id), async (ids) => {
    try {
      await reorderEvents({ updates: ids.map((id, order) => ({ id, order })) });
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to reorder timeline"));
    }
  });

  const renderIcon = (iconName: string, className?: string) => {
    const IconComponent = getCareerIcon(iconName);
    return <IconComponent className={className} />;
  };

  if (eventsQuery === undefined) {
    return <Spinner label="Loading timeline..." />;
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-6 lg:h-full">
    <ResumeFilesPanel />
    <TwoColumns pane={pane} className="flex-1 lg:min-h-0">
      {/* Status Messages */}
      {error && (
        <div className="col-span-full">
          <ErrorDisplay error={error} onDismiss={() => setError(null)} />
        </div>
      )}
      {success && (
        <div className="col-span-full">
          <SuccessDisplay
            message={success}
            onDismiss={() => setSuccess(null)}
          />
        </div>
      )}

      <ListPanel label="Timeline events">
        <ListHeader title="Timeline Events">
          <Button onClick={handleCreateNew} variant="primary" size="sm">
            <Plus className="w-4 h-4" aria-hidden="true" />
            New
          </Button>
        </ListHeader>
        <p className="text-xs text-muted mb-3 pointer-coarse:hidden">Drag to reorder</p>
        <div className={LIST}>
          {sortedEvents.length === 0 && <EmptyList>No events yet. Add your first career milestone!</EmptyList>}
          {sortedEvents.map((event) => (
            <ListRow
              key={event._id}
              name={event.title}
              drag={drag(event._id)}
              selected={selectedEvent?._id === event._id && !isCreating}
              onSelect={() => {
                setIsCreating(false);
                setSelectedEvent(event as CareerEvent);
                pane.open();
              }}
            >
              {renderIcon(event.iconName, "w-4 h-4 shrink-0 text-(--color-accent) group-data-selected/row:text-current")}
              <span className="flex-1 min-w-0">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{event.title}</span>
                  <span className={`${ROW_NOTE} shrink-0`}>{event.year}</span>
                </span>
                {event.location && <span className={`${ROW_NOTE} block truncate`}>{event.location}</span>}
              </span>
            </ListRow>
          ))}
        </div>
      </ListPanel>

      <DetailPanel label="Timeline event" back="All events">
        {selectedEvent || isCreating ? (
          <>
            <DetailHeader
              icon={
                <span className="p-2 bg-(--color-accent)/10 rounded-lg">{renderIcon(formData.iconName, "w-5 h-5 text-(--color-accent)")}</span>
              }
              title={isCreating ? "New Event" : formData.title || "Untitled"}
              note={[formData.year, formData.location].filter(Boolean).join(" • ")}
            >
              <EditActions
                isEditing={isEditing}
                isSaving={isSaving}
                onEdit={() => setIsEditing(true)}
                onCancel={handleCancel}
                onSave={handleSave}
                onDelete={selectedEvent ? () => setDeleteConfirm(selectedEvent._id) : undefined}
                deleteLabel="Delete event"
              />
            </DetailHeader>

            {/* Form Fields */}
            <div className={DETAIL_BODY}>
              {/* Year */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">Year</label>
                <Input
                  value={formData.year}
                  onChange={(e) => {
                    setFormData({ ...formData, year: e.target.value });
                    setIsEditing(true);
                  }}
                  disabled={!isEditing}
                  placeholder="2024 or 2020-2024"
                />
              </div>

              {/* Title */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">Title</label>
                <Input
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({ ...formData, title: e.target.value });
                    setIsEditing(true);
                  }}
                  disabled={!isEditing}
                  placeholder="Job title or milestone"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Description
                </label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => {
                    setFormData({ ...formData, description: e.target.value });
                    setIsEditing(true);
                  }}
                  disabled={!isEditing}
                  rows={4}
                  placeholder="Describe this milestone..."
                />
              </div>

              {/* Location */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">
                  Location (optional)
                </label>
                <Input
                  value={formData.location}
                  onChange={(e) => {
                    setFormData({ ...formData, location: e.target.value });
                    setIsEditing(true);
                  }}
                  disabled={!isEditing}
                  placeholder="City, State or Company"
                />
              </div>

              {/* Icon Selection */}
              <div>
                <label className="block mb-2 text-sm font-medium text-ink">Icon</label>
                <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
                  {VALID_ICONS.map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setFormData({ ...formData, iconName });
                        }
                      }}
                      disabled={!isEditing}
                      className={`flex justify-center p-3 rounded-lg transition focus-ring ${
                        formData.iconName === iconName
                          ? "bg-(--color-accent)/20 text-(--color-accent) ring-2 ring-(--color-accent)"
                          : "bg-(--color-muted-accent) text-muted hover:text-ink disabled:opacity-40"
                      }`}
                      title={iconName}
                      aria-label={iconName}
                      aria-pressed={formData.iconName === iconName}
                    >
                      {renderIcon(iconName, "w-5 h-5")}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <EmptyDetail icon={Calendar}>Select an event to view or edit</EmptyDetail>
        )}
      </DetailPanel>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleteConfirm(null)}
          title="Delete Event?"
          onConfirm={() => handleDelete(deleteConfirm as Id<"careerTimeline">)}
        />
      )}
    </TwoColumns>
    </div>
  );
};

export default CareerTimelineTabEnhanced;
