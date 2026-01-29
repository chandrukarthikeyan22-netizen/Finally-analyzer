
import { DashboardConfig, ColumnInfo, DataRow } from '../types';

export const analyzeDataLocal = (
    columns: ColumnInfo[],
    data: DataRow[]
): DashboardConfig => {
    // 1. Identify Column Types
    const numberColumns = columns.filter(c => c.type === 'number');
    const stringColumns = columns.filter(c => c.type === 'string');
    const dateColumns = columns.filter(c => c.type === 'date');

    // 2. Generate KPIs
    const kpis: DashboardConfig['kpis'] = [];

    // KPI 1: Total Records
    kpis.push({
        label: "Total Records",
        column: columns[0]?.name || "Rows",
        operation: "count",
        format: "number"
    });

    // KPI 2 & 3: Stats on first few numeric columns
    numberColumns.slice(0, 3).forEach(col => {
        kpis.push({
            label: `Total ${col.name}`,
            column: col.name,
            operation: "sum",
            format: "number"
        });
        kpis.push({
            label: `Avg ${col.name}`,
            column: col.name,
            operation: "avg",
            format: "number"
        });
    });

    // Limit to 4 KPIs
    const selectedKpis = kpis.slice(0, 4);

    // 3. Generate Charts
    const charts: DashboardConfig['charts'] = [];
    let chartIdCounter = 1;

    // Chart 1: Bar Chart (Categorical vs First Numeric)
    if (stringColumns.length > 0 && numberColumns.length > 0) {
        charts.push({
            id: `chart-${chartIdCounter++}`,
            type: 'bar',
            title: `${numberColumns[0].name} by ${stringColumns[0].name}`,
            description: `Shows the sum of ${numberColumns[0].name} for each ${stringColumns[0].name}`,
            xAxisKey: stringColumns[0].name,
            dataKey: numberColumns[0].name,
            aggregation: 'sum'
        });
    }

    // Chart 2: Line Chart (Date vs First Numeric) OR (Index vs Numeric)
    if (dateColumns.length > 0 && numberColumns.length > 0) {
        charts.push({
            id: `chart-${chartIdCounter++}`,
            type: 'line',
            title: `${numberColumns[0].name} Trend`,
            description: `Timeline of ${numberColumns[0].name} over ${dateColumns[0].name}`,
            xAxisKey: dateColumns[0].name,
            dataKey: numberColumns[0].name,
            aggregation: 'sum' // or avg
        });
    } else if (numberColumns.length > 1) {
        // Scatter plot of two numerics
        charts.push({
            id: `chart-${chartIdCounter++}`,
            type: 'scatter',
            title: `${numberColumns[0].name} vs ${numberColumns[1].name}`,
            description: `Correlation between ${numberColumns[0].name} and ${numberColumns[1].name}`,
            xAxisKey: numberColumns[0].name,
            dataKey: numberColumns[1].name,
            aggregation: 'raw'
        });
    }

    // Chart 3: Pie Chart (Distribution of a categorical column)
    if (stringColumns.length > 0) {
        // We need to count occurrences. dataKey would be "count" essentially.
        // But our logic expects a numeric column to aggregate.
        // If we have a numeric column, we can do Sum of Num by Cat.
        // If we rely on count, the current dashboard might expect a dataKey. 
        // Let's stick to Sum of Num for now if possible.
        if (numberColumns.length > 0) {
            charts.push({
                id: `chart-${chartIdCounter++}`,
                type: 'pie',
                title: `${numberColumns[0].name} Distribution`,
                description: `Share of ${numberColumns[0].name} by ${stringColumns[0].name}`,
                xAxisKey: stringColumns[0].name,
                dataKey: numberColumns[0].name,
                aggregation: 'sum'
            });
        }
    }

    // Fallback charts if we didn't get enough
    if (charts.length === 0 && numberColumns.length > 0) {
        // Histogram-ish bar chart?
        // Just plotting row index vs value
        charts.push({
            id: `chart-${chartIdCounter++}`,
            type: 'line',
            title: `${numberColumns[0].name} Overview`,
            description: `Raw values of ${numberColumns[0].name}`,
            xAxisKey: columns[0].name, // Use first column as X (might be ID)
            dataKey: numberColumns[0].name,
            aggregation: 'raw'
        });
    }

    return {
        title: "Data Analysis (Local Mode)",
        domain: "General Data",
        summary: "Analysis generated using local heuristics (No AI).",
        kpis: selectedKpis,
        charts: charts,
        recommendations: [
            "AI features are disabled or unavailable.",
            "Connect an API Key for deeper insights.",
            "Charts are generated based on column types."
        ],
        statisticalAnalysis: `Dataset contains ${data.length} rows and ${columns.length} columns.`,
        forecastAnalysis: "Forecast not available in local mode."
    };
};
