import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import CareerContentManagement from "../CareerContentManagement/CareerContentManagement";
import DiscoveryManagementPage from "./DiscoveryManagementPage";

export default function CareerDiscovery() {
  return <SuperAdminLayout>
    <CareerContentManagement />
    <DiscoveryManagementPage group="career" />
  </SuperAdminLayout>;
}