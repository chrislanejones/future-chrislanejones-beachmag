type AssignedMedia<Id> = { _id: Id; url: string; assignedToType?: string };

/**
 * A library picture assigned to a post in the Media Manager outranks the post's
 * own coverImage (convex/blogPosts.ts), so a new featured image, or none, only
 * shows once those are unassigned. They stay in the library.
 */
export function outrankedMedia<Id>(assigned: AssignedMedia<Id>[], cover: string): Id[] {
  return assigned.filter((media) => media.assignedToType === "blogPost" && media.url !== cover).map((media) => media._id);
}
