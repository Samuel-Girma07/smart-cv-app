export function extractTypstCode(text: string): string | null {
  const regex = /```typst\s*\n([\s\S]*?)```/;
  const match = text.match(regex);
  return match ? match[1].trim() : null;
}
