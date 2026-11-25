
import { Building2 } from "lucide-react";
import PerformanceBreakdown from "./PerformanceBreakdown";

export default function ClientPerformance({
    data = [],
    totalCollected = 0,
    loading = false,
}) {
    return (
        <PerformanceBreakdown
            title="Client Performance"
            description="Collections grouped by current account client"
            entityLabel="Client"
            icon={Building2}
            color="#f59e0b"
            data={data}
            totalCollected={totalCollected}
            loading={loading}
        />
    );
}