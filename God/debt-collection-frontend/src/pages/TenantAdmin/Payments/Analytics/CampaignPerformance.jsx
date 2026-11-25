
import { Target } from "lucide-react";
import PerformanceBreakdown from "./PerformanceBreakdown";

export default function CampaignPerformance({
    data = [],
    totalCollected = 0,
    loading = false,
}) {
    return (
        <PerformanceBreakdown
            title="Campaign Collections"
            description="Payments attributed to collection campaigns"
            entityLabel="Campaign"
            icon={Target}
            color="#06b6d4"
            data={data}
            totalCollected={totalCollected}
            loading={loading}
        />
    );
}