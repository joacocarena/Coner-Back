// azure-cognitiveservices-speech.js
require('dotenv').config()
const sdk = require('microsoft-cognitiveservices-speech-sdk');
const blendShapeNames = require('./blendshapeNames');
const _ = require('lodash');

let SSML = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xml:lang="es-AR">
<voice name="es-AR-ElenaNeural">
  <mstts:viseme type="FacialExpression"/>
  __TEXT__
</voice>
</speak>`;

const key = process.env.AZURE_KEY;
const region = process.env.AZURE_REGION;
        
/**
 * Node.js server code to convert text to speech
 * @returns stream
 * @param {*} key your resource key
 * @param {*} region your resource region
 * @param {*} text text to convert to audio/speech
 * @param {*} filename optional - best for long text - temp file for converted speech/audio
 */

// Check if Azure credentials are available
if (!key || !region) {
    console.warn('Azure credentials not found. Generating mock data for testing.');
    
    // Generate mock blend data for testing
    let mockBlendData = [];
    let timeStep = 1/60;
    let timeStamp = 0;
    let duration = Math.max(2, text.length * 0.1); // Estimate duration based on text length
    let frameCount = Math.floor(duration * 60);
    
    for (let i = 0; i < frameCount; i++) {
        let blend = {};
        _.each(blendShapeNames, (shapeName, j) => {
            // Generate some basic mouth movement
            if (shapeName.includes('jaw') || shapeName.includes('mouth')) {
                blend[shapeName] = Math.sin(timeStamp * 10) * 0.3 + 0.1;
            } else {
                blend[shapeName] = 0;
            }
        });
        
        mockBlendData.push({
            time: timeStamp,
            blendshapes: blend
        });
        timeStamp += timeStep;
    }
    
    let randomString = Math.random().toString(36).slice(2, 7);
    let filename = `/speech-${randomString}.mp3`;
    
    // Return mock data
    return Promise.resolve({blendData: mockBlendData, filename: filename});
}

const textToSpeech = async (text, voice)=> {
    
    // convert callback function to promise
    return new Promise((resolve, reject) => {
        
//TODO: CAMBIAR VOZ
        // Use provided voice or default to Jenny Neural
        const voiceName = voice || "en-US-JennyNeural";
        let ssml = SSML.replace("__TEXT__", text).replace("__VOICE__", voiceName);

        
        const speechConfig = sdk.SpeechConfig.fromSubscription(key, region);
        speechConfig.speechSynthesisOutputFormat = 5; // mp3
        
        let audioConfig = null;
        
        // if (filename) {
        let randomString = Math.random().toString(36).slice(2, 7);
        let filename = `./public/speech-${randomString}.mp3`;
        audioConfig = sdk.AudioConfig.fromAudioFileOutput(filename);
        // }

        let blendData = [];
        let timeStep = 1/60;
        let timeStamp = 0;

        const synthesizer = new sdk.SpeechSynthesizer(speechConfig, audioConfig);

        // Subscribes to viseme received event
        synthesizer.visemeReceived = function (s, e) {

            // `Animation` is an xml string for SVG or a json string for blend shapes
            var animation = JSON.parse(e.animation);

            _.each(animation.BlendShapes, blendArray => {

                let blend = {};
                _.each(blendShapeNames, (shapeName, i) => {
                    blend[shapeName] = blendArray[i];
                });
        
                blendData.push({
                    time: timeStamp,
                    blendshapes: blend
                });
                timeStamp += timeStep;
            });

        }


        synthesizer.speakSsmlAsync(
            ssml,
            result => {
                
                synthesizer.close();
                resolve({blendData, filename: `/speech-${randomString}.mp3`});

            },
            error => {
                synthesizer.close();
                reject(error);
            }); 
    });
};

module.exports = textToSpeech;