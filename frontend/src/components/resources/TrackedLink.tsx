"use client";

import type { ReactNode } from "react";
import { trackResourceClick } from "@/lib/api";
import { Icon } from "../ui/Icon";

/** A link that adds one to an anonymous "support resource visits" counter (SDG impact metric). */
export function TrackedLink({
  resourceId,
  href,
  external = false,
  className,
  children,
}: {
  resourceId: string;
  href: string;
  external?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={() => trackResourceClick(resourceId)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      {external ? (
        <>
          {" "}
          <Icon name="external" size={14} />
          <span className="visually-hidden">(opens in a new tab)</span>
        </>
      ) : null}
    </a>
  );
}
