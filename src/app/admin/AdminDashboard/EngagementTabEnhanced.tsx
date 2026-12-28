"use client";

import React, { useState } from "react";
import {
  Heart,
  MessageCircle,
  CheckCircle,
  ExternalLink,
  ThumbsUp,
} from "lucide-react";
import { useQuery } from "convex/react";
import { useSiteMutation } from "@/app/admin/hooks/useSiteMutation";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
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
  PANEL,
  ROW_NOTE,
  SearchBox,
  TwoColumns,
  usePane,
} from "../components/panels";
import { usePager } from "../components/paging";
import { fullDate, shortDate } from "../components/dates";
import { ConfirmDialog } from "@/components/ui/dialog";

const PAGE_SIZE = 10;

interface BlogComment {
  _id: Id<"blogComments">;
  postId: Id<"blogPosts">;
  postTitle: string;
  postSlug: string;
  parentId?: Id<"blogComments">;
  authorName: string;
  authorEmail: string;
  content: string;
  approved: boolean;
  createdAt: number;
  updatedAt: number;
}

interface LikesStats {
  total: number;
  byPost: {
    postId: string;
    postTitle: string;
    postSlug: string;
    likesCount: number;
  }[];
}

const EngagementTabEnhanced = () => {
  // Keep the raw result: undefined means Convex is still loading.
  const commentsQuery = useQuery(api.blogPosts.getAllCommentsAdmin);
  const comments = commentsQuery ?? [];
  const likesData = useQuery(api.blogPosts.getAllLikesAdmin) as
    | LikesStats
    | undefined;
  const pendingCount = useQuery(api.blogPosts.getPendingCommentsCount) ?? 0;

  const approveComment = useSiteMutation(api.blogPosts.approveComment);
  const deleteComment = useSiteMutation(api.blogPosts.deleteComment);

  const [activeTab, setActiveTab] = useState<"comments" | "likes">("comments");
  const [selectedComment, setSelectedComment] = useState<BlogComment | null>(
    null
  );
  const pane = usePane();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "pending" | "approved"
  >("all");
  const [error, setError] = useState<Error | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Auto-select during render instead of in an effect: setting the selection
  // makes the condition false on the very next pass, so this converges without
  // the extra render (and the flash of nothing selected) an effect would cost.
  if (comments.length > 0 && !selectedComment) {
    const pendingComment = comments.find((c) => !c.approved);
    setSelectedComment((pendingComment || comments[0]) as BlogComment);
  }

  const handleApprove = async (commentId: Id<"blogComments">) => {
    try {
      await approveComment({ commentId });
      setSuccess("Comment approved successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to approve comment")
      );
    }
  };

  const handleDelete = async (commentId: Id<"blogComments">) => {
    try {
      await deleteComment({ commentId });
      setSuccess("Comment deleted successfully");
      setDeleteConfirm(null);
      if (selectedComment?._id === commentId) {
        setSelectedComment(null);
        pane.close();
      }
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to delete comment")
      );
    }
  };

  const filteredComments = comments.filter((comment) => {
    const matchesSearch =
      comment.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.authorEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.postTitle.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter =
      filterStatus === "all" ||
      (filterStatus === "pending" && !comment.approved) ||
      (filterStatus === "approved" && comment.approved);

    return matchesSearch && matchesFilter;
  });

  const pager = usePager(filteredComments, PAGE_SIZE, `${filterStatus} ${searchQuery}`);
  const likesPager = usePager(likesData?.byPost ?? [], PAGE_SIZE);

  if (commentsQuery === undefined || likesData === undefined) {
    return <Spinner label="Loading engagement data..." />;
  }

  return (
    <div className="flex flex-col gap-4 lg:h-full">
      {/* Status Messages */}
      {error && <ErrorDisplay error={error} onDismiss={() => setError(null)} />}
      {success && (
        <SuccessDisplay message={success} onDismiss={() => setSuccess(null)} />
      )}

      <FilterTabs
        label="Comments or likes"
        className="mb-0 w-full sm:w-80"
        options={[
          { id: "comments", label: "Comments", icon: MessageCircle, count: comments.length },
          { id: "likes", label: "Likes", icon: Heart, count: likesData.total },
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === "comments" && (
        <TwoColumns pane={pane} className="flex-1 min-h-0">
          <ListPanel label="Comments">
            <ListHeader title="Comments">
              {pendingCount > 0 && (
                <span className="px-2 py-1 bg-(--color-accent) text-(--color-on-accent) text-xs font-bold rounded-full">
                  {pendingCount} pending
                </span>
              )}
            </ListHeader>
            <SearchBox label="Search comments" value={searchQuery} onChange={setSearchQuery} />
            <FilterTabs
              label="Show comments"
              options={[
                { id: "all", label: "All" },
                { id: "pending", label: "Pending" },
                { id: "approved", label: "Approved" },
              ]}
              value={filterStatus}
              onChange={setFilterStatus}
            />
            <div className={LIST}>
              {pager.total === 0 && <EmptyList>No comments found</EmptyList>}
              {pager.items.map((comment) => (
                <ListRow
                  key={comment._id}
                  selected={selectedComment?._id === comment._id}
                  onSelect={() => {
                    setSelectedComment(comment as BlogComment);
                    pane.open();
                  }}
                >
                  {comment.approved ? (
                    <CheckCircle className="w-4 h-4 shrink-0 text-(--color-success) group-data-selected/row:text-current" aria-label="Approved" />
                  ) : (
                    <MessageCircle className="w-4 h-4 shrink-0 text-(--color-warn) group-data-selected/row:text-current" aria-label="Pending" />
                  )}
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium truncate">{comment.authorName}</span>
                      <span className={`${ROW_NOTE} shrink-0`}>{shortDate(comment.createdAt)}</span>
                    </span>
                    <span className={`${ROW_NOTE} block truncate`}>on {comment.postTitle}</span>
                    <span className={`${ROW_NOTE} block truncate mt-0.5`}>{comment.content}</span>
                  </span>
                </ListRow>
              ))}
            </div>
            <Pager label="Pages of comments" pager={pager} />
          </ListPanel>

          <DetailPanel label="Comment" back="All comments">
            {selectedComment ? (
              <>
                <DetailHeader title={selectedComment.authorName} note={selectedComment.authorEmail}>
                  {!selectedComment.approved && (
                    <Button onClick={() => handleApprove(selectedComment._id)} variant="primary" size="sm">
                      <ThumbsUp className="w-4 h-4" aria-hidden="true" />
                      Approve
                    </Button>
                  )}
                  <DeleteButton label="Delete comment" onClick={() => setDeleteConfirm(selectedComment._id)} />
                </DetailHeader>

                {/* Comment Content */}
                <div className={DETAIL_BODY}>
                  {/* Meta Info */}
                  <div className="flex flex-wrap gap-4 text-sm">
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full ${
                        selectedComment.approved
                          ? "bg-green-500/10 text-green-500"
                          : "bg-(--color-warn)/10 text-(--color-warn)"
                      }`}
                    >
                      {selectedComment.approved ? "Approved" : "Pending"}
                    </span>
                    <span className="text-muted">
                      {fullDate(selectedComment.createdAt)}
                    </span>
                  </div>

                  {/* Post Link */}
                  <div className="p-3 bg-(--color-muted-accent) rounded-lg">
                    <p className="text-xs text-muted mb-1">Comment on:</p>
                    <a
                      href={`/blog/${selectedComment.postSlug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-ink hover:text-(--color-accent) transition"
                    >
                      <span className="font-medium">
                        {selectedComment.postTitle}
                      </span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  {/* Comment Body */}
                  <div className="p-4 bg-(--color-muted-accent) rounded-xl">
                    <p className="text-ink whitespace-pre-wrap break-words leading-relaxed">
                      {selectedComment.content}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <EmptyDetail icon={MessageCircle}>Select a comment to view</EmptyDetail>
            )}
          </DetailPanel>
        </TwoColumns>
      )}

      {/* Likes Tab Content */}
      {activeTab === "likes" && (
        <div className={`${PANEL} p-4 lg:p-6 flex-1`}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-(--color-ink) text-lg">
                Likes Overview
              </h3>
              <p className="text-muted text-sm">
                Total likes across all posts: {likesData?.total ?? 0}
              </p>
            </div>
          </div>

          {likesData && likesData.byPost.length > 0 ? (
            <div className="space-y-3">
              {likesPager.items.map((post, index) => (
                <div
                  key={post.postId}
                  className="flex items-center gap-4 p-4 bg-(--color-muted-accent) rounded-xl hover:ring-2 hover:ring-(--color-accent) transition"
                >
                  <div className="w-8 h-8 rounded-full bg-(--color-accent)/10 flex items-center justify-center text-(--color-accent) font-bold">
                    {likesPager.start + index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <a
                      href={`/blog/${post.postSlug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-ink hover:text-(--color-accent) transition break-words"
                    >
                      {post.postTitle}
                      {" "}<ExternalLink className="inline w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-(--color-accent)">
                    <Heart className="w-5 h-5" fill="currentColor" />
                    <span className="font-bold">{post.likesCount}</span>
                  </div>
                  {/* Progress Bar */}
                  <div className="max-sm:hidden w-32 h-2 bg-muted-accent rounded-full overflow-hidden">
                    <div
                      className="h-full bg-(--color-accent) rounded-full transition-all"
                      style={{
                        width: `${(post.likesCount / (likesData.total || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              <Pager label="Pages of liked posts" pager={likesPager} />
            </div>
          ) : (
            <div className="text-center py-12">
              <Heart className="w-12 h-12 mx-auto text-muted opacity-40 mb-4" />
              <p className="text-muted">No likes yet</p>
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleteConfirm(null)}
          title="Delete Comment?"
          onConfirm={() => handleDelete(deleteConfirm as Id<"blogComments">)}
        />
      )}
    </div>
  );
};

export default EngagementTabEnhanced;
