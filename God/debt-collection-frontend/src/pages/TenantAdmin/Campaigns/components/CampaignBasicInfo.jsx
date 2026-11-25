const CampaignBasicInfo = ({ form, handleChange, inputClass, labelClass }) => {
    return (
        <div className="space-y-5">
            <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                    Campaign information
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Give your campaign a name and set its schedule.
                </p>
            </div>

            <div>
                <label className={labelClass}>
                    Campaign Name *
                </label>

                <input
                    name="campaign_name"
                    value={form.campaign_name}
                    onChange={handleChange}
                    placeholder="e.g. October Recovery Campaign"
                    className={inputClass}
                    required
                />
            </div>

            <div>
                <label className={labelClass}>
                    Description
                </label>

                <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe the campaign's purpose..."
                    rows={3}
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label className={labelClass}>
                        Priority
                    </label>

                    <select
                        name="priority"
                        value={form.priority}
                        onChange={handleChange}
                        className={inputClass}
                    >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                       
                    </select>
                </div>

                <div>
                    <label className={labelClass}>
                        Start Date
                    </label>

                    <input
                        type="date"
                        name="start_date"
                        value={form.start_date}
                        onChange={handleChange}
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className={labelClass}>
                        End Date
                    </label>

                    <input
                        type="date"
                        name="end_date"
                        value={form.end_date}
                        min={form.start_date || undefined}
                        onChange={handleChange}
                        className={inputClass}
                    />
                </div>
            </div>
        </div>
    );
};

export default CampaignBasicInfo;