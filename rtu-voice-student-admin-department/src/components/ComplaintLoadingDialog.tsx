import { Modal } from "@/components/Modal";
import { RouteLoading } from "@/components/RouteStates";

export function ComplaintLoadingDialog({
  trackingId,
  kind,
  onClose,
}: {
  trackingId: string;
  kind: "details" | "updates";
  onClose: () => void;
}) {
  const isDetails = kind === "details";

  return (
    <Modal
      open
      onClose={onClose}
      align="center"
      size={isDetails ? "lg" : "sm"}
      variant={isDetails ? "sheet" : "dialog"}
      title={isDetails ? `Loading complaint details for ${trackingId}` : `Loading updates for ${trackingId}`}
      hideHeader
      hideClose
    >
      <RouteLoading label={isDetails ? "Loading complaint details..." : "Loading updates..."} compact />
    </Modal>
  );
}
