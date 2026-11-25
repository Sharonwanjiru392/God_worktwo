
import { UserCheck } from "lucide-react";
import PerformanceBreakdown from "./PerformanceBreakdown";

export default function AgentPerformance({
    data = [],
    totalCollected = 0,
    loading = false,
}) {
    return (
        <PerformanceBreakdown
            title="Agent Performance"
            description="Collections attributed to individual agents"
            entityLabel="Agent"
            icon={UserCheck}
            color="#10b981"
            data={data}
            totalCollected={totalCollected}
            loading={loading}
        />
    );
}