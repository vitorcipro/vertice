"use client";

import React from "react";

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-extrabold">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push(
        <em key={key++} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push(
        <code key={key++} className="rounded bg-black/5 px-1 py-0.5 font-mono text-[0.9em]">
          {raw.slice(1, -1)}
        </code>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function VerticeMarkdown({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  const normalized = (content || "")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .trim();

  if (!normalized) return null;

  const blocks = normalized.split(/\n{2,}/);

  return (
    <div className={`space-y-2.5 ${className}`}>
      {blocks.map((block, bIdx) => {
        const lines = block
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) return null;

        const isBulletList = lines.every((l) => /^[-*•]\s+/.test(l));
        const isOrderedList = lines.every((l) => /^\d+[.)]\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={bIdx} className="space-y-1.5 pl-1">
              {lines.map((l, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5A94D4]" />
                  <span>{renderInline(l.replace(/^[-*•]\s+/, ""))}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (isOrderedList) {
          return (
            <ol key={bIdx} className="space-y-1.5 pl-1">
              {lines.map((l, i) => {
                const m = l.match(/^(\d+)[.)]\s+(.*)$/);
                return (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-extrabold text-[#5A94D4]">{m ? `${m[1]}.` : `${i + 1}.`}</span>
                    <span>{renderInline(m ? m[2] : l)}</span>
                  </li>
                );
              })}
            </ol>
          );
        }

        const temListaNoMeio = lines.some((l) => /^([-*•]|\d+[.)])\s+/.test(l));
        if (temListaNoMeio) {
          return (
            <div key={bIdx} className="space-y-1.5">
              {lines.map((l, i) => {
                if (/^[-*•]\s+/.test(l)) {
                  return (
                    <div key={i} className="flex items-start gap-2 pl-1">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5A94D4]" />
                      <span>{renderInline(l.replace(/^[-*•]\s+/, ""))}</span>
                    </div>
                  );
                }
                const ord = l.match(/^(\d+)[.)]\s+(.*)$/);
                if (ord) {
                  return (
                    <div key={i} className="flex items-start gap-2 pl-1">
                      <span className="font-extrabold text-[#5A94D4]">{ord[1]}.</span>
                      <span>{renderInline(ord[2])}</span>
                    </div>
                  );
                }
                return <p key={i}>{renderInline(l.replace(/^#{1,4}\s+/, ""))}</p>;
              })}
            </div>
          );
        }

        return (
          <p key={bIdx} className="leading-relaxed">
            {lines.map((l, i) => (
              <React.Fragment key={i}>
                {i > 0 && <br />}
                {renderInline(l.replace(/^#{1,4}\s+/, ""))}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
