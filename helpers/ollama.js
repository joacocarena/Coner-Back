const axios = require('axios');
const { response } = require('express');

const OLLAMA_HOST = 'http://localhost:11434';
const OLLAMA_MODEL = 'llama3.2:3b'; // Modelo mas liviano

async function askOllama(prompt) {
    const {data} = await axios.post(`${OLLAMA_HOST}/api/generate`, {
        model: OLLAMA_MODEL,
        prompt,
        stream: true, // la respuesta va en pedazos (no espero a que este completa para retornar algo)
        options: {
            temperature: 0.4, // respuesta más determinística para velocidad
            num_predict: 60, // respuesta más corta para velocidad
            num_ctx: 1024, // solo lee 1024 tokens por contexto
        }
    }, {timeout: 8_000, responseType: 'stream'});
    let fullResp = '';
    for await (const chunk of data) {
        const lines = chunk.toString().split('\n');
        for (const line of lines) {
            if (line.trim()) {
                try {
                    const data = JSON.parse(line);
                    if (data.response) {
                        fullResp += data.response;
                    }
                } catch (e) {
                    // ignoro lineas que no son JSON valido
                }
            }
        }
    }
    return fullResp.trim();
}

module.exports = {askOllama};