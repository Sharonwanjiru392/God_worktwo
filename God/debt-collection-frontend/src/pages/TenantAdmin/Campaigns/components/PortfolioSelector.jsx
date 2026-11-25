import { RefreshCw } from 'lucide-react';

const getPortfolioId = (portfolio) =>
    Number(portfolio.portfolio_id ?? portfolio.id);

const getPortfolioName = (portfolio) =>
    portfolio.portfolio_name ??
    portfolio.name ??
    `Portfolio ${getPortfolioId(portfolio)}`;

const PortfolioSelector = ({
    portfolios = [],
    selectedPortfolioIds = [],
    togglePortfolio,
    loadingTargets,
    selectedPortfolios = [],
    portfolioAccounts = [],
}) => {
    return (
        <div className="space-y-4">
            <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Portfolios
                </label>

                <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    {loadingTargets ? (
                        <div className="flex items-center gap-2 py-3 text-sm text-slate-500 dark:text-slate-400">
                            <RefreshCw size={16} className="animate-spin" />
                            Loading portfolios...
                        </div>
                    ) : portfolios.length === 0 ? (
                        <p className="text-sm text-slate-400">
                            No portfolios available.
                        </p>
                    ) : (
                        portfolios.map((portfolio) => {
                            const id = getPortfolioId(portfolio);

                            return (
                                <label
                                    key={id}
                                    className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-slate-50 dark:hover:bg-slate-800"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedPortfolioIds.includes(id)}
                                        onChange={() => togglePortfolio(id)}
                                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    />

                                    <span className="text-sm text-slate-700 dark:text-slate-200">
                                        {getPortfolioName(portfolio)}
                                    </span>
                                </label>
                            );
                        })
                    )}
                </div>
            </div>

            {selectedPortfolios.length > 0 && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm dark:border-blue-900/50 dark:bg-blue-950/30">
                    <p className="font-semibold text-blue-800 dark:text-blue-300">
                        Selected portfolios
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2">
                        {selectedPortfolios.map((portfolio) => (
                            <span
                                key={getPortfolioId(portfolio)}
                                className="rounded-full bg-white px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                            >
                                {getPortfolioName(portfolio)}
                            </span>
                        ))}
                    </div>

                    <p className="mt-2 text-blue-700 dark:text-blue-400">
                        {portfolioAccounts.length} account
                        {portfolioAccounts.length === 1 ? '' : 's'} available across the selected portfolios.
                    </p>
                </div>
            )}
        </div>
    );
};

export default PortfolioSelector;