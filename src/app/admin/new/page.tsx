import { PostForm } from "../PostForm";

export default function NewPostPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Nouveau post</h1>
      <PostForm />
    </div>
  );
}
