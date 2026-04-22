const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI('AIzaSyDyyd3aCQju3WEo2uJjb5aBV5JVP30EIYQ');

async function listModels() {
    try {
        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + process.env.GEMINI_API_KEY);
        const data = await response.json();
        console.log(data);
    } catch (e) {
        console.error(e);
    }
}

listModels();
