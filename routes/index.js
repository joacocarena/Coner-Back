var express = require('express');
var router = express.Router();
var textToSpeech = require('../helpers/tts');
var {askOllama} = require('../helpers/ollama');

/* GET home page. */
router.post('/talk', function(req, res, next) {

  textToSpeech(req.body.text, req.body.voice)
  .then(result => {
    res.json(result);    
  })
  .catch(err => {
    res.json({});
  });

});

router.post('/chat', async function(req, res) {
  try {
    const {prompt, voice} = req.body;
    const answer = await askOllama(prompt || 'Hola');
    const ttsResult = await textToSpeech(answer, voice);
    // devuelvo lo mismo que /talk + el texto generado por ollama:
    res.json({...ttsResult, text: answer});
  } catch(err) {
    console.log(err);
    res.status(500).json({error: 'error en Chat/TTS'});
  }
});

module.exports = router;
