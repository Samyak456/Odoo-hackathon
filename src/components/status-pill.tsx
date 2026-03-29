import { cn } from "@/lib/utils";

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "status-pill",
        status === "APPROVED" && "status-pill--approved",
        status === "REJECTED" && "status-pill--rejected",
        status === "PENDING" && "status-pill--pending",
      )}
    >
      {status}
    </span>
  );
}
