import { uiStyles } from "@/src/components/ui/tailwind-styles";
export default function DashboardLoading() {
  return (
    <main className={uiStyles.dashboardLoading} role="status">
      Đang mở workspace...
    </main>
  );
}
