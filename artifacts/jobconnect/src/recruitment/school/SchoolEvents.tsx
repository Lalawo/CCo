import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { EventForm, EventList } from "../employer/Events";
import { SchoolOwner } from "./SchoolJobs";

/** School portal screens for events. They reuse the employer list and form; the API checks SCHOOL_ADMIN on every call. */
export default function SchoolEvents() {
  return <SchoolAdminLayout><SchoolOwner><EventList /></SchoolOwner></SchoolAdminLayout>;
}
export function SchoolEventForm() {
  return <SchoolAdminLayout><SchoolOwner><EventForm /></SchoolOwner></SchoolAdminLayout>;
}
