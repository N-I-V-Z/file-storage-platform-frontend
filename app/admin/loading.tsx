import { uiStyles } from "@/src/components/ui/tailwind-styles";
export default function AdminLoading() {
  return (
    <main className={uiStyles.dashboardLoading} role="status">
      Đang mở báo cáo quản trị...
    </main>
  );
}
