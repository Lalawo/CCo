import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { NotificationList } from "@/recruitment/candidate/Notifications";
import { ImportantEmailSetting } from "@/recruitment/workflows";

/** Thông báo của cán bộ trường: nơi thực tập cần duyệt, câu hỏi tuyển sinh, doanh nghiệp trả lời. */
export default function SchoolNotifications() {
  return <SchoolAdminLayout><NotificationList /><ImportantEmailSetting audience="owner" /></SchoolAdminLayout>;
}
