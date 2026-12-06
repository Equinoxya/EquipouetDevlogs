import type { Metadata } from "next";
import { PostView, postMetadata } from "@/components/PostView";

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  return postMetadata((await params).slug, "guide");
}

export default function PostPage({ params }: PageProps<"/guides/[slug]">) {
  return <PostView params={params} kind="guide" />;
}
