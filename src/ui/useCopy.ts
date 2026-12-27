import { useEffect, useState } from 'react';

const FEEDBACK_MS = 1500;

/** Copie un texte et indique pendant un court instant que c'est fait. */
export function useCopy() {
  const [copiedAt, setCopiedAt] = useState<number | null>(null);

  useEffect(() => {
    if (copiedAt === null) return;
    const timer = setTimeout(() => setCopiedAt(null), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copiedAt]);

  async function copy(text: string) {
    if (await writeToClipboard(text)) setCopiedAt(Date.now());
  }

  return { isCopied: copiedAt !== null, copy };
}

async function writeToClipboard(text: string): Promise<boolean> {
  // navigator.clipboard n'existe pas quand le site est servi en HTTP.
  if (!window.isSecureContext) return copyFromHiddenField(text);

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyFromHiddenField(text);
  }
}

function copyFromHiddenField(text: string): boolean {
  const field = document.createElement('textarea');
  field.value = text;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  const isCopied = document.execCommand('copy');
  field.remove();
  return isCopied;
}
