"use client";

import React, { useState, useEffect } from "react";
import {
  Mail,
  MailOpen,
  Phone,
  Calendar,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id, Doc } from "../../../../convex/_generated/dataModel";
import { ErrorDisplay } from "../components/ErrorDisplay";
import { SuccessDisplay } from "../components/SuccessDisplay";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import {
  DeleteButton,
  DETAIL_BODY,
  DetailHeader,
  DetailPanel,
  EmptyDetail,
  EmptyList,
  FilterTabs,
  LIST,
  ListHeader,
  ListPanel,
  ListRow,
  Pager,
  ROW_NOTE,
  SearchBox,
  TwoColumns,
  usePane,
} from "../components/panels";
import { usePager } from "../components/paging";
import { fullDate, shortDate } from "../components/dates";
import { ConfirmDialog } from "@/components/ui/dialog";

const PAGE_SIZE = 10;

// Derived from the Convex schema (SSOT) instead of a hand-rolled shape.
type ContactMessage = Doc<"contactMessages">;

const MessagesTabEnhanced = () => {
  // Keep the raw result: undefined means Convex is still loading.
  const messagesQuery = useQuery(api.contactMessages.getAll);
  const messages = messagesQuery ?? [];
  const markAsRead = useMutation(api.contactMessages.markAsRead);
  const markAsUnread = useMutation(api.contactMessages.markAsUnread);
  const setSpam = useMutation(api.contactMessages.setSpam);
  const deleteMessage = useMutation(api.contactMessages.deleteMessage);

  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(
    null
  );
  const pane = usePane();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "unread" | "read" | "spam">(
    "all"
  );
  const [error, setError] = useState<Error | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Auto-select first unread message or first message
  // Auto-select during render instead of in an effect: setting the selection
  // makes the condition false on the very next pass, so this converges without
  // the extra render (and the flash of nothing selected) an effect would cost.
  if (messages.length > 0 && !selectedMessage) {
    const unreadMessage = messages.find((m) => !m.read && !m.spam);
    setSelectedMessage((unreadMessage || messages.find((m) => !m.spam) || messages[0]) as ContactMessage);
  }

  // Mark as read once it is on screen: on a phone the first message is selected
  // behind the list, where nobody has read it. The state update waits for the mutation, so
  // nothing is set synchronously inside the effect.
  const selectedId = selectedMessage?._id;
  const selectedUnread = !!selectedMessage && !selectedMessage.read;
  useEffect(() => {
    if (!selectedId || !selectedUnread || !pane.isShown()) return;
    markAsRead({ id: selectedId })
      .then(() =>
        setSelectedMessage((prev) =>
          prev?._id === selectedId ? { ...prev, read: true } : prev,
        ),
      )
      .catch((err) => console.error("Failed to mark as read:", err));
  }, [selectedId, selectedUnread, markAsRead, pane]);

  const handleMarkAsUnread = async (id: Id<"contactMessages">) => {
    try {
      await markAsUnread({ id });
      setSelectedMessage((prev) => prev?._id === id ? { ...prev, read: false } : prev);
    } catch (err) {
      console.error("Failed to mark as unread:", err);
    }
  };

  const handleSetSpam = async (id: Id<"contactMessages">, spam: boolean) => {
    try {
      await setSpam({ id, spam });
      setSelectedMessage((prev) => prev?._id === id ? { ...prev, spam } : prev);
      setSuccess(spam ? "Moved to Spam" : "Moved out of Spam");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to move the message"));
    }
  };

  const handleDelete = async (id: Id<"contactMessages">) => {
    try {
      await deleteMessage({ id });
      setSuccess("Message deleted successfully");
      setDeleteConfirm(null);
      if (selectedMessage?._id === id) {
        setSelectedMessage(null);
        pane.close();
      }
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to delete message")
      );
    }
  };

  const handleSelectMessage = (message: ContactMessage) => {
    setSelectedMessage(message);
    pane.open();
  };

  const filteredMessages = messages.filter((message) => {
    const matchesSearch =
      message.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      message.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      message.message.toLowerCase().includes(searchQuery.toLowerCase());

    // Spam has a list of its own and stays out of the others.
    const matchesFilter = message.spam
      ? filterStatus === "spam"
      : filterStatus === "all" ||
        (filterStatus === "unread" && !message.read) ||
        (filterStatus === "read" && message.read);

    return matchesSearch && matchesFilter;
  });

  const unreadCount = messages.filter((m) => !m.read && !m.spam).length;
  const spamCount = messages.filter((m) => m.spam).length;

  const pager = usePager(filteredMessages, PAGE_SIZE, `${filterStatus} ${searchQuery}`);

  if (messagesQuery === undefined) {
    return <Spinner label="Loading messages..." />;
  }

  return (
    <TwoColumns pane={pane} className="lg:h-full">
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

      <ListPanel label="Messages">
        <ListHeader title="Messages">
          {unreadCount > 0 && (
            <span className="px-2 py-1 bg-(--color-accent) text-(--color-on-accent) text-xs font-bold rounded-full">
              {unreadCount} new
            </span>
          )}
        </ListHeader>
        <SearchBox label="Search messages" value={searchQuery} onChange={setSearchQuery} />
        <FilterTabs
          label="Show messages"
          options={[
            { id: "all", label: "All" },
            { id: "unread", label: "Unread" },
            { id: "read", label: "Read" },
            { id: "spam", label: "Spam", count: spamCount },
          ]}
          value={filterStatus}
          onChange={setFilterStatus}
        />
        <div className={LIST}>
          {pager.total === 0 && <EmptyList>No messages found</EmptyList>}
          {pager.items.map((message) => (
            <ListRow
              key={message._id}
              selected={selectedMessage?._id === message._id}
              onSelect={() => handleSelectMessage(message as ContactMessage)}
            >
              {message.read ? (
                <MailOpen className="w-4 h-4 shrink-0 text-muted group-data-selected/row:text-current" aria-label="Read" />
              ) : (
                <Mail className="w-4 h-4 shrink-0 text-(--color-accent) group-data-selected/row:text-current" aria-label="Unread" />
              )}
              <span className="flex-1 min-w-0">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{message.name}</span>
                  <span className={`${ROW_NOTE} shrink-0`}>{shortDate(message.createdAt)}</span>
                </span>
                <span className={`${ROW_NOTE} block truncate mt-0.5`}>{message.message}</span>
              </span>
            </ListRow>
          ))}
        </div>
        <Pager label="Pages of messages" pager={pager} />
      </ListPanel>

      <DetailPanel label="Message" back="All messages">
        {selectedMessage ? (
          <>
            <DetailHeader title={selectedMessage.name} note={selectedMessage.email}>
              <DeleteButton label="Delete message" onClick={() => setDeleteConfirm(selectedMessage._id)} />
            </DetailHeader>

            {/* Message Content */}
            <div className={DETAIL_BODY}>
              {/* Meta Info */}
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2 text-muted">
                  <Calendar className="w-4 h-4" />
                  <span>{fullDate(selectedMessage.createdAt)}</span>
                </div>
                {selectedMessage.phone && (
                  <div className="flex items-center gap-2 text-muted">
                    <Phone className="w-4 h-4" />
                    <a
                      href={`tel:${selectedMessage.phone}`}
                      className="hover:text-ink transition"
                    >
                      {selectedMessage.phone}
                    </a>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full ${
                      selectedMessage.read
                        ? "bg-muted-accent text-muted"
                        : "bg-(--color-accent)/10 text-(--color-accent)"
                    }`}
                  >
                    {selectedMessage.read ? "Read" : "Unread"}
                  </span>
                  <span className="px-2 py-0.5 text-xs bg-muted-accent text-muted rounded-full">
                    {selectedMessage.source}
                  </span>
                </div>
              </div>

              {/* Message Body */}
              <div className="p-4 bg-(--color-muted-accent) rounded-xl">
                <p className="text-ink whitespace-pre-wrap break-words leading-relaxed">
                  {selectedMessage.message}
                </p>
              </div>

              {/* Quick Actions */}
              <div className="flex gap-3 flex-wrap">
                <Button variant="primary" className="gap-2" asChild>
                  <a href={`mailto:${selectedMessage.email}`}>
                    <Mail className="w-4 h-4" />
                    Reply
                  </a>
                </Button>
                {selectedMessage.phone && (
                  <Button variant="secondary" className="gap-2" asChild>
                    <a href={`tel:${selectedMessage.phone}`}>
                      <Phone className="w-4 h-4" />
                      Call
                    </a>
                  </Button>
                )}
                <Button
                  variant="secondary"
                  className="gap-2"
                  onClick={() => handleMarkAsUnread(selectedMessage._id)}
                >
                  <Mail className="w-4 h-4" />
                  Mark as Unread
                </Button>
                <Button
                  variant="secondary"
                  className="gap-2"
                  onClick={() => handleSetSpam(selectedMessage._id, !selectedMessage.spam)}
                >
                  {selectedMessage.spam ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                  {selectedMessage.spam ? "Not spam" : "Mark as spam"}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <EmptyDetail icon={Mail}>Select a message to view</EmptyDetail>
        )}
      </DetailPanel>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleteConfirm(null)}
          title="Delete Message?"
          onConfirm={() => handleDelete(deleteConfirm as Id<"contactMessages">)}
        />
      )}
    </TwoColumns>
  );
};

export default MessagesTabEnhanced;
