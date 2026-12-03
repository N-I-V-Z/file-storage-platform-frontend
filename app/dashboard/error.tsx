"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className={uiStyles.dashboardError}>
      <div className={uiStyles.dashboardErrorCard}>
        <h1>Không thể mở workspace</h1>
        <p>Đã xảy ra lỗi khi tải trang. Vui lòng thử lại.</p>
        <button
          type="button"
          className={uiStyles.buttonPrimary}
          onClick={reset}
        >
          Thử lại
        </button>
      </div>
    </main>
  );
}
