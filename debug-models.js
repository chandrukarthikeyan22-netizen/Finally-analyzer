import fs from 'fs';
import path from 'path';

async function main() {
    try {
        // Read .env file manually
        const envPath = path.resolve(process.cwd(), '.env');
        if (!fs.existsSync(envPath)) {
            console.error("No .env file found");
            return;
        }
        const envContent = fs.readFileSync(envPath, 'utf-8');
        const match = envContent.match(/GEMINI_API_KEY=(.*)/);
        const apiKey = match ? match[1].trim() : null;

        if (!apiKey || apiKey.includes('your_api_key')) {
            console.error("Invalid or missing API KEY in .env");
            return;
        }

        console.log(`Checking models for API Key: ${apiKey.substring(0, 8)}...`);

        // Fetch models list directly from API
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            console.error("API Error:", data.error);
            return;
        }

        console.log("\nAvailable Models:");
        if (data.models) {
            data.models.forEach(m => {
                // Filter for generateContent supported models
                if (m.supportedGenerationMethods.includes('generateContent')) {
                    console.log(`- ${m.name}`);
                }
            });
        } else {
            console.log("No models found in response:", data);
        }

    } catch (e) {
        console.error("Script Error:", e);
    }
}

main();
