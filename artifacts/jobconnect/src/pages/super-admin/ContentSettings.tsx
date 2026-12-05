import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import WebsiteSettings from "./WebsiteManagement/WebsiteSettings";

export default function ContentSettings() {
  return (
    <SuperAdminLayout>
      <WebsiteSettings />
    </SuperAdminLayout>
  );
}