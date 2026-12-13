"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";
import { FormError, SubmitButton, initialFormState } from "@/components/forms/fields";
import { uploadAvatar } from "../actions";

const MAX = 512;

/** Resizes the chosen photo to 512px WebP in the browser first: small upload, fast on mobile data. */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/webp", 0.85));
  return blob ? new File([blob], "avatar.webp", { type: "image/webp" }) : file;
}

export function AvatarForm() {
  const [state, action] = useActionState(uploadAvatar, initialFormState);
  const [preview, setPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [processed, setProcessed] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onPick(file: File | undefined) {
    setLocalError(null);
    setProcessed(null);
    if (!file) return;
    try {
      const small = await shrink(file);
      setProcessed(small);
      setPreview(URL.createObjectURL(small));
    } catch {
      setLocalError("We couldn't read that image. Try a JPG, PNG or WebP photo.");
    }
  }

  return (
    <form
      action={(fd) => {
        if (processed) fd.set("avatar", processed);
        return action(fd);
      }}
      className="space-y-5"
    >
      <FormError message={localError ?? state.error} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="mx-auto flex size-40 items-center justify-center overflow-hidden rounded-full border border-gunmetal bg-carbon steel-grid text-steel transition-colors hover:border-titanium"
        aria-label="Choose a profile photo"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable
          <img src={preview} alt="Your chosen profile photo" className="size-full object-cover" />
        ) : (
          <Camera className="size-10" strokeWidth={1.4} aria-hidden />
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => onPick(e.target.files?.[0])}
      />
      <SubmitButton pendingLabel="Uploading…" className={processed ? "" : "pointer-events-none opacity-40"}>
        Save photo
      </SubmitButton>
      <Link
        href="/onboarding/preferences"
        className="flex min-h-11 items-center justify-center text-sm text-steel underline underline-offset-4 hover:text-platinum"
      >
        Skip for now
      </Link>
    </form>
  );
}
