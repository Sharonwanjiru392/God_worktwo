
import { Users } from "lucide-react";
import PerformanceBreakdown from "./PerformanceBreakdown";

export default function TeamPerformance({
    data = [],
    totalCollected = 0,
    loading = false,
}) {
    return (
        <PerformanceBreakdown
            title="Team Performance"
            description="Collections attributed to each team"
            entityLabel="Team"
            icon={Users}
            color="#3b82f6"
            data={data}
            totalCollected={totalCollected}
            loading={loading}
        />
    );
}