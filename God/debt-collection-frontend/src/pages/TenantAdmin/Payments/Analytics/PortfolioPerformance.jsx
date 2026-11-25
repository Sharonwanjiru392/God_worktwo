
import { BriefcaseBusiness } from "lucide-react";
import PerformanceBreakdown from "./PerformanceBreakdown";

export default function PortfolioPerformance({
    data = [],
    totalCollected = 0,
    loading = false,
}) {
    return (
        <PerformanceBreakdown
            title="Portfolio Performance"
            description="Collections grouped by current account portfolio"
            entityLabel="Portfolio"
            icon={BriefcaseBusiness}
            color="#a855f7"
            data={data}
            totalCollected={totalCollected}
            loading={loading}
        />
    );
}