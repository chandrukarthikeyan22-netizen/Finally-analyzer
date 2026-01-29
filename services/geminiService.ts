import { GoogleGenerativeAI } from "@google/generative-ai";
import { DashboardConfig, ColumnInfo, DataRow, AdvancedAnalyticsResult } from '../types';

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");
  return new GoogleGenerativeAI(apiKey);
};

export const analyzeData = async (
  columns: ColumnInfo[],
  sampleData: DataRow[]
): Promise<DashboardConfig> => {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  const prompt = `
    You are an expert Chief Data Officer and Data Scientist. 
    I have a dataset with the following columns: ${JSON.stringify(columns)}.
    Here is a sample of the first 20 rows: ${JSON.stringify(sampleData.slice(0, 20))}.

    Your goal is to create a configuration for a "PowerBI-style" dashboard to visualize this data effectively.
    
    1. **Domain Detection**: Identify the business or scientific domain.
    2. **KPIs**: Suggest 3-4 Key Performance Indicators (KPIs) to display at the top (e.g., Total Revenue, Avg Age). Specify the column and the operation (sum, avg, count).
    3. **Charts**: Suggest 4-6 different charts (bar, pie, line, scatter, area). 
       - Ensure you select valid numerical columns for the 'dataKey' (Y-axis) and categorical or time columns for 'xAxisKey'.
       - For scatter plots, both axes should usually be numerical.
    4. **Recommendations**: Give 3 specific, actionable business or domain recommendations based on typical patterns in this type of data.
    5. **Analysis**: Provide a brief paragraph of statistical analysis/summary.
    6. **Forecast**: Provide a text-based forecast analysis if time-series data is present, otherwise provide a general trend prediction.

    Return the response strictly as a JSON object matching this schema. Do not use Markdown code blocks.
  `;

  // We can't pass the schema object directly to generationConfig in the same way as the other SDK might imply for all fields,
  // but we can instruct the model via prompt or use responseSchema if supported by the specific model version.
  // For Gemini 1.5 Flash, JSON mode is supported. We'll include the schema in the prompt to be safe and ensure structure.

  const schemaDescription = JSON.stringify({
    title: "string",
    domain: "string",
    summary: "string",
    kpis: [{ label: "string", column: "string", operation: "sum|avg|count|max|min", format: "currency|number|percentage" }],
    charts: [{ id: "string", type: "bar|pie|line|area|scatter", title: "string", description: "string", xAxisKey: "string", dataKey: "string", aggregation: "sum|avg|count|raw|max|min" }],
    recommendations: ["string"],
    statisticalAnalysis: "string",
    forecastAnalysis: "string"
  });

  const finalPrompt = `${prompt}\n\nStrictly follow this JSON schema:\n${schemaDescription}`;

  try {
    const result = await model.generateContent(finalPrompt);
    const response = await result.response;
    const text = response.text();

    if (!text) throw new Error("No response from AI");

    // Clean up potential markdown code blocks if any
    const cleanText = text.replace(/```json\n?|\n?```/g, "").trim();

    return JSON.parse(cleanText) as DashboardConfig;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

export const performAdvancedAnalysis = async (
  columns: ColumnInfo[],
  sampleData: DataRow[]
): Promise<AdvancedAnalyticsResult> => {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  // We increase the sample size slightly for ML if possible, but limit token usage
  const dataContext = JSON.stringify(sampleData.slice(0, 50));

  const prompt = `
    You are an expert Data Scientist running advanced Machine Learning algorithms.
    Columns: ${JSON.stringify(columns)}
    Data Sample: ${dataContext}

    Perform the following 4 analyses. If the data is not suitable for a specific analysis (e.g., no time series for forecast), set "suitable" to false.

    1. **Forecast (Time Series)**: 
       - Identify a date column and a value column. 
       - Return 10-15 historical points and 5-10 PREDICTED future points based on the trend (Linear or Exponential Smoothing).
    
    2. **Regression (Linear/Logistic)**: 
       - Identify two highly correlated numerical variables (X and Y).
       - Generate a series of points representing the actual data.
       - Calculate a regression line (y = mx + b) and provide points for that line.
       - Estimate R-Squared.

    3. **Clustering (K-Means/KNN style)**:
       - Identify 2 numerical dimensions suitable for clustering.
       - "Simulate" a clustering algorithm to group the sample data into 3 distinct clusters (e.g., "High Value", "Low Value", "Outliers").
       - Assign a cluster name to each point.

    4. **Distribution (Histogram)**:
       - Pick the most important numerical distribution column.
       - Create 5-8 histogram bins (range strings) and count the frequency.

    5. **Model Evaluation**:
       - If the data works for Classification (categorical target) or Regression (numerical target), perform a train/test evaluation simulation.
       - Provide Accuracy, Precision, Recall, F1 for Classification.
       - Provide RMSE, MAE for Regression.
    
    6. **Statistical Tests**:
       - Run 2-3 relevant statistical tests (T-Test, Chi-Square, ANOVA) to check relationships between columns.
       - Provide the test name, statistic value, p-value, and interpretation.

    Return the response strictly as a JSON object matching this schema. Do not use Markdown code blocks.
  `;

  const schemaDescription = JSON.stringify({
    forecast: { suitable: "boolean", label: "string", insight: "string", data: [{ date: "string", value: "number", type: "historical|forecast" }] },
    regression: { suitable: "boolean", label: "string", xAxis: "string", yAxis: "string", rSquared: "number", insight: "string", data: [{ x: "number", y: "number", regressionLine: "number" }] },
    clustering: { suitable: "boolean", label: "string", xAxis: "string", yAxis: "string", insight: "string", data: [{ x: "number", y: "number", cluster: "string", name: "string" }] },
    distribution: { suitable: "boolean", label: "string", column: "string", insight: "string", data: [{ range: "string", count: "number" }] },
    modelMetrics: { suitable: "boolean", label: "string", type: "classification|regression", accuracy: "number", precision: "number", recall: "number", f1Score: "number", rmse: "number", mae: "number", insight: "string" },
    statisticalTests: [{ testName: "string", statistic: "number", pValue: "number", result: "string", interpretation: "string" }]
  });

  const finalPrompt = `${prompt}\n\nStrictly follow this JSON schema:\n${schemaDescription}`;

  try {
    const result = await model.generateContent(finalPrompt);
    const response = await result.response;
    const text = response.text();

    if (!text) throw new Error("No ML response from AI");

    // Clean up potential markdown code blocks if any
    const cleanText = text.replace(/```json\n?|\n?```/g, "").trim();

    return JSON.parse(cleanText) as AdvancedAnalyticsResult;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};
