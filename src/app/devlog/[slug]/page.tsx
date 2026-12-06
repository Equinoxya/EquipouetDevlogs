import type { Metadata } from "next";
import { PostView, postMetadata } from "@/components/PostView";

export async function generateMetadata({ params }: PageProps<"/devlog/[slug]">): Promise<Metadata> {
  return postMetadata((await params).slug, "devlog");
}

export default function PostPage({ params }: PageProps<"/devlog/[slug]">) {
  return <PostView params={params} kind="devlog" />;
}
