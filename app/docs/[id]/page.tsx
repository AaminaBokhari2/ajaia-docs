import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentWithRole } from "@/lib/documents";
import { can } from "@/lib/permissions";
import AppBar from "@/components/AppBar";
import Editor from "@/components/Editor";
import ShareDialog from "@/components/ShareDialog";
import DeleteButton from "@/components/DeleteButton";

export const dynamic = "force-dynamic";

export default async function DocumentPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const found = await getDocumentWithRole(params.id, user.id);
  if (!found) notFound();
  const { doc, role } = found;
  const db = await getDb();
  const people = (
    await db.execute({
      sql: `SELECT u.id, u.name FROM users u
            WHERE u.id = (SELECT ownerId FROM documents WHERE id = ?)
               OR u.id IN (SELECT userId FROM document_shares WHERE documentId = ?)
            ORDER BY u.name`,
      args: [doc.id, doc.id],
    })
  ).rows as unknown as { id: string; name: string }[];

  const meta =
    role === "owner" ? (
      <span className="pill bg-white/10 text-white">You own this</span>
    ) : (
      <>
        <span>Shared by {doc.ownerName}</span>
        <span className={`pill ${role === "editor" ? "bg-marigold/20 text-marigold" : "bg-white/10 text-white"}`}>
          {role === "editor" ? "Can edit" : "View only"}
        </span>
      </>
    );

  return (
    <>
      <AppBar user={user} />
      <Editor
        docId={doc.id}
        initialTitle={doc.title}
        initialContent={JSON.parse(doc.content)}
        canEdit={can(role, "edit")}
        canRename={can(role, "rename")}
        meta={meta}
        people={people}
        aiEnabled={Boolean(process.env.AI_API_KEY)}
        actions={
          can(role, "share") ? (
            <>
              <ShareDialog docId={doc.id} />
              <DeleteButton docId={doc.id} />
            </>
          ) : null
        }
      />
    </>
  );
}
