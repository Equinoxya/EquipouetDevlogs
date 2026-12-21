"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { setLike } from "@/app/devlog/actions";

const storageKey = (postId: string) => `like:${postId}`;

// Local storage can be blocked by the browser: the like still works, it just isn't remembered.
function readLike(postId: string) {
  try {
    return localStorage.getItem(storageKey(postId));
  } catch {
    return null;
  }
}

function saveLike(postId: string, likeId: string | null) {
  try {
    if (likeId) localStorage.setItem(storageKey(postId), likeId);
    else localStorage.removeItem(storageKey(postId));
  } catch {}
}

const noSubscription = () => () => {};

export function LikeButton({ postId, initialCount }: Readonly<{ postId: string; initialCount: number }>) {
  const stored = useSyncExternalStore(noSubscription, () => readLike(postId), () => null);
  // undefined: not clicked yet, use the stored like.
  const [clicked, setClicked] = useState<string | null | undefined>(undefined);
  const [count, setCount] = useState(initialCount);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const likeId = clicked === undefined ? stored : clicked;
  const liked = likeId !== null;

  const toggle = () => {
    const previous = { likeId, count };
    const id = likeId ?? crypto.randomUUID();
    // Show the result right away, roll back if the server refuses.
    setFailed(false);
    setClicked(liked ? null : id);
    setCount(Math.max(0, count + (liked ? -1 : 1)));
    startTransition(async () => {
      const newCount = await setLike(postId, id, !liked).catch(() => null);
      startTransition(() => {
        if (newCount === null) {
          setClicked(previous.likeId);
          setCount(previous.count);
          setFailed(true);
        } else {
          saveLike(postId, liked ? null : id);
          setCount(newCount);
        }
      });
    });
  };

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={liked}
        aria-label={`Like this post (${count})`}
        className={`btn disabled:!opacity-100 ${liked ? "btn-dark" : ""}`}
      >
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z" />
        </svg>
        {liked ? "Liked" : "Like"}
        <span className="tabular-nums">{count}</span>
      </button>
      {failed && <p role="alert" className="mt-2 text-sm font-semibold text-red-400">Couldn&apos;t save your like, please try again later.</p>}
    </div>
  );
}
